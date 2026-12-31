#!/usr/bin/env python3
"""Applies an explicitly approved inventory report through the local admin API.

The command is fail-closed: it requires --confirm, approved changes, admin
credentials, a pre-write backup, and post-write verification for every field.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


ALLOWED_FIELDS = {
    "name", "address", "description", "characteristics", "mapa_url", "active",
    "isFeatured", "disponibilidad", "lat", "lng", "technical", "schedule",
    "duration", "hours", "weekdays", "route_name", "route_mode", "waypoints",
    "routePath",
}


def load_env_files() -> None:
    """Load simple KEY=value entries without overriding exported variables."""
    for filename in (".env", ".env.local"):
        path = Path(filename)
        if not path.is_file():
            continue
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


def request(base_url: str, method: str, path: str, *, body: object | None = None, cookie: str = "") -> tuple[int, dict]:
    payload = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
    headers = {"Accept": "application/json", "Origin": base_url.rstrip("/")}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    if cookie:
        headers["Cookie"] = cookie
    req = urllib.request.Request(base_url.rstrip("/") + path, data=payload, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"API {method} {path} devolvió {error.code}: {detail}") from error


def login(base_url: str, username: str, password: str) -> str:
    payload = json.dumps({"username": username, "password": password}).encode("utf-8")
    req = urllib.request.Request(
        base_url.rstrip("/") + "/api/admin/login",
        data=payload,
        headers={"Accept": "application/json", "Content-Type": "application/json", "Origin": base_url.rstrip("/")},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req) as response:
            cookie = response.headers.get("Set-Cookie", "").split(";", 1)[0]
            if not cookie:
                raise RuntimeError("El login no devolvió cookie administrativa.")
            return cookie
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"Login administrativo rechazado ({error.code}).") from error


def approved_changes(report: dict) -> list[dict]:
    changes = report.get("changes", [])
    if not isinstance(changes, list) or not changes:
        raise ValueError("El reporte no contiene una lista 'changes' aprobable.")
    result = []
    for index, item in enumerate(changes, 1):
        if not isinstance(item, dict) or item.get("approved") is not True:
            raise ValueError(f"Cambio #{index} no tiene approved=true.")
        canonical_id = item.get("canonical_id")
        patch = item.get("changes")
        if not isinstance(canonical_id, str) or not canonical_id.strip():
            raise ValueError(f"Cambio #{index} no tiene canonical_id válido.")
        if not isinstance(patch, dict) or not patch:
            raise ValueError(f"Cambio #{index} no tiene campos para actualizar.")
        unknown = sorted(set(patch) - ALLOWED_FIELDS)
        if unknown:
            raise ValueError(f"Campos no permitidos en {canonical_id}: {', '.join(unknown)}")
        result.append({"canonical_id": canonical_id.strip(), "changes": patch})
    return result


def main() -> int:
    load_env_files()
    parser = argparse.ArgumentParser(description="Aplica cambios aprobados del inventario vía API administrativa.")
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--confirm", action="store_true", help="Confirma explícitamente la escritura.")
    parser.add_argument("--base-url", default=os.getenv("INVENTORY_API_URL", "http://127.0.0.1:3000"))
    parser.add_argument("--backup-dir", type=Path, default=Path("tmp/inventory-backups"))
    args = parser.parse_args()

    if not args.confirm:
        raise SystemExit("Bloqueado: agregá --confirm para autorizar la aplicación.")
    report = json.loads(args.report.read_text(encoding="utf-8"))
    changes = approved_changes(report)
    username = os.getenv("ADMIN_USER", "").strip()
    password = os.getenv("ADMIN_PASSWORD", "")
    if not username or not password:
        raise SystemExit("Bloqueado: definí ADMIN_USER y ADMIN_PASSWORD en el entorno local.")

    cookie = login(args.base_url, username, password)
    backup: dict[str, object] = {"created_at": datetime.now(timezone.utc).isoformat(), "supports": []}
    for change in changes:
        _, response = request(args.base_url, "GET", f"/api/admin/supports/{change['canonical_id']}", cookie=cookie)
        backup["supports"].append(response.get("data"))
    args.backup_dir.mkdir(parents=True, exist_ok=True)
    backup_path = args.backup_dir / f"inventory-{datetime.now().strftime('%Y%m%d-%H%M%S')}.json"
    backup_path.write_text(json.dumps(backup, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for change in changes:
        request(args.base_url, "PATCH", f"/api/admin/supports/{change['canonical_id']}", body=change["changes"], cookie=cookie)

    for change in changes:
        _, response = request(args.base_url, "GET", f"/api/admin/supports/{change['canonical_id']}", cookie=cookie)
        current = response.get("data") or {}
        mismatches = [key for key, expected in change["changes"].items() if current.get(key) != expected]
        if mismatches:
            raise RuntimeError(f"Validación posterior falló en {change['canonical_id']}: {', '.join(mismatches)}")

    print(f"Aplicados y validados {len(changes)} soportes.")
    print(f"Backup: {backup_path}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, RuntimeError, json.JSONDecodeError) as error:
        print(f"inventory:apply bloqueado: {error}", file=sys.stderr)
        raise SystemExit(1)
