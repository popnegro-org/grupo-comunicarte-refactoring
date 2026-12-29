#!/usr/bin/env python3
"""Extracts source-document text for inventory review.

This is intentionally a read-only dry-run tool. It never writes to the database
or changes the source documents; it emits a JSON report for human review.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import zipfile
from pathlib import Path
from xml.etree import ElementTree


ROOT = Path("docs/inventario/source")
SUPPORTED = {".pdf", ".pptx"}
XML_NS = "{http://schemas.openxmlformats.org/drawingml/2006/main}"


def extract_pdf(path: Path) -> str:
    result = subprocess.run(
        ["pdftotext", "-layout", str(path), "-"],
        check=True,
        capture_output=True,
        text=True,
    )
    return result.stdout


def extract_pptx(path: Path) -> str:
    chunks: list[str] = []
    with zipfile.ZipFile(path) as archive:
        slide_names = sorted(
            name for name in archive.namelist()
            if re.fullmatch(r"ppt/slides/slide\d+\.xml", name)
        )
        for name in slide_names:
            root = ElementTree.fromstring(archive.read(name))
            text = [node.text.strip() for node in root.iter(f"{XML_NS}t") if node.text and node.text.strip()]
            if text:
                slide_number = Path(name).stem.replace("slide", "", 1)
                chunks.append(f"[slide {slide_number}]\n" + "\n".join(text))
    return "\n\n".join(chunks)


def summarize(text: str) -> dict[str, object]:
    normalized = re.sub(r"\s+", " ", text).strip()
    ids = sorted(set(re.findall(r"\b(?:mza|ba)-(?:trad|led|mov)-\d{2}\b", normalized, re.IGNORECASE)))
    return {
        "characters": len(text),
        "lines": len(text.splitlines()),
        "canonical_ids": ids,
        "preview": normalized[:500],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera un reporte dry-run de PDFs/PPTX de inventario.")
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--output", type=Path, help="Escribe el JSON en esta ruta; por defecto imprime en stdout.")
    args = parser.parse_args()

    documents = sorted(path for path in args.root.rglob("*") if path.is_file() and path.suffix.lower() in SUPPORTED)
    report = {"mode": "dry-run", "root": str(args.root), "documents": []}
    for path in documents:
        text = extract_pdf(path) if path.suffix.lower() == ".pdf" else extract_pptx(path)
        report["documents"].append({
            "path": str(path),
            "format": path.suffix.lower().replace(".", "", 1),
            "summary": summarize(text),
            "text": text,
        })

    rendered = json.dumps(report, ensure_ascii=False, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered + "\n", encoding="utf-8")
        print(f"Wrote dry-run report: {args.output}")
    else:
        print(rendered)


if __name__ == "__main__":
    main()
