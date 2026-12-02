# Revalidación técnica — 2026-12-02

**Repositorio:** `popnegro-org/grupo-comunicarte-refactoring`  
**PR:** [#90](https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/90)  
**Rama:** `pmv-validation-candidate`  
**HEAD auditado antes de este documento:** `2d1e7e7c267cbd291861e66ff3ca884fe001674c`  
**Estado:** revalidación read-only; no merge, no cambios en Production ni secretos.

## 1. GitHub y automatización

El HEAD auditado estaba asociado a:
- CI run `46796818316`: SUCCESS (lint/typecheck, unit tests, build y bundle budget).
- CI Candidate run `46796818439`: SUCCESS (dependency audit, typecheck, unit tests, build, bundle budget y smoke/E2E autenticados en Render QA, Render Preview, Neon Preview y Vercel Preview).
- Visual QA run `46796818369`: SUCCESS como bootstrap; la comparación contra una baseline aprobada fue omitida. No acredita regresión visual aprobada.

El PR #90 continúa OPEN, base `main`, head `pmv-validation-candidate`; no se detectaron reviews formales ni threads inline.

## 2. Autenticación administrativa: código ya preparado

Inspección de `src/server/adminPassword.ts`, `src/server/adminAuthConfig.ts`, `src/server/adminService.ts` y tests:
- El verificador acepta únicamente `scrypt$16384$<salt-hex>$<hash-hex>`.
- Usa `scryptSync` y `timingSafeEqual`; rechaza plaintext, formatos inválidos y hash ausente.
- `hasAdminAuthConfiguration` exige `ADMIN_USER`, hash scrypt válido y `ADMIN_SECRET` dedicado. No acepta `JWT_SECRET` como fallback.
- Los tests `adminPassword.test.ts` y `admin-auth-config.test.ts` cubren validación scrypt, contraseña incorrecta, plaintext rechazado, hash inválido, secret dedicado y usuario vacío.

**Conclusión:** la protección está implementada en código candidato. El bloqueo P0 restante es operacional: Vercel no tiene `ADMIN_PASSWORD_HASH`; los metadatos de configuración muestran `ADMIN_PASSWORD` legado aún presente, `JWT_SECRET` y `ADMIN_SECRET` compartidos entre Preview/Production. No cambiar variables ni secretos sin aprobación del operador. El acceso admin debe quedar cerrado hasta que la configuración scrypt válida y el secret dedicado estén establecidos en cada entorno.

## 3. Neon runtime y privilegios efectivos

Proyecto `mute-math-07036388`, base `neondb`. Consultas SELECT en Production (`br-wandering-sky-aunq6lad`) y Preview (`br-muddy-cell-au64infb`).

| Rol | LOGIN | SUPERUSER | CREATEDB | CREATEROLE | REPLICATION | BYPASSRLS | DB/Schema CREATE | SELECT/INSERT/UPDATE/DELETE |
|---|---|---|---|---|---|---|---|---|
| `app_runtime_prod` | Sí | No | No | No | No | No | No / No | 14 / 13 / 10 / 7 |
| `app_runtime_preview` | Sí | No | No | No | No | No | No / No | 14 / 13 / 10 / 7 |
| `app_runtime_vercel_preview_v2` | Sí | No | No | No | No | No | No / No | 14 / 13 / 10 / 7 |

Además:
- Sin membresías de roles para los tres runtimes.
- USAGE + SELECT en 6 secuencias por rol; UPDATE en 0 secuencias.
- Sin default privileges en `public` que otorguen grants futuros a estos roles.
- Sin SELECT sobre `leads`, `users`, `roles` o `google_credentials`; sin DELETE sobre `supports`.
- RLS habilitado: 0/36 tablas en ambas ramas. RLS queda fuera del alcance PMV y no debe confundirse con aislamiento SaaS multi-tenant.

Todas las consultas fueron read-only.

## 4. Inventario y conciliación

| Entorno | Total | Activos asignados | Activos sin tenant | Inactivos sin tenant |
|---|---:|---:|---:|---:|
| Production | 29 | 29 | 0 | 0 |
| Preview | 46 | 28 | 2 | 16 |

Production conserva los 29 soportes activos y disponibles, incluido `mza-trad-16` en `tenant-default` conforme a autorización previa. Preview conserva 18 registros en cuarentena sin tenant. No se forzó paridad ni se modificaron asignaciones.

Los tres PDFs fuente documentan 28 soportes; `mza-trad-16` es adicional y no aparece en ellos. Los PDFs indican que `bue-trad-08`, `bue-trad-09` y `bue-trad-10` no estaban disponibles, pero el criterio operativo expreso del propietario mantiene `Disponible` en Neon. Esa decisión no constituye confirmación comercial actual.

## 5. Verificación HTTP

### Production
- `GET /api/health`: 200, DB connected.
- `GET /api/supports`: 200, 29 activos, todos `disponible`.
- `GET /api/admin/supports` sin token: 401.
- Hallazgo: `media[].metadata.storage_key` aparece en respuesta pública. Es metadata interna, no una credencial.

### Vercel Preview
- Deployment `dpl_D9dnJWbovGrBN1rNVySSDVe5LYMU`, READY, SHA auditado exacto.
- `GET /api/health`: 200, DB connected, branch Neon `br-muddy-cell-au64infb`.
- `GET /api/supports`: 200, 28 activos disponibles; no se observa `storage_key` ni metadata privada equivalente.
- `GET /api/supports/mza-trad-16`: 404, cuarentena respetada.

La candidata incorpora sanitización de metadata pública. Production aún ejecuta el código de `main`, por lo que la corrección no está desplegada allí.

## 6. Variables Vercel: inventario de nombres y alcance (sin valores)

- `ADMIN_PASSWORD_HASH`: ausente.
- `ADMIN_PASSWORD`: variable Production-only y otra variable Preview sin `gitBranch` (alcance general).
- `JWT_SECRET` y `ADMIN_SECRET`: presentes con alcance compartido Preview/Production.
- `R2_BUCKET_NAME`: variable global Production/Preview/Development; existe override Preview branch-scoped para la candidata. El fallback global permanece para otros Preview/Development sin override.
- `DATABASE_URL`: Production usa `app_runtime_prod`; Preview candidato usa `app_runtime_vercel_preview_v2`; fallback global limitado a Development.

No se leyeron valores descifrados ni se cambiaron variables.

## 7. Media Kit

En Neon Preview hay 10 Media Kits: 5 `draft`, 5 `ready`; ninguno tiene `pdf_url` o `ppt_url` persistidos. El estado `ready` no prueba exportación ni entrega.

## 8. Pendientes y gates

1. **P0:** provisionar hash scrypt y secret dedicado por entorno, retirar variables plaintext y separar/rotar `JWT_SECRET` y `ADMIN_SECRET`. Human Gate obligatorio para cambios de variables/secretos.
2. **P1:** resolver fallback global de `R2_BUCKET_NAME` y verificar bucket por entorno antes de habilitar escrituras.
3. **P1:** desplegar sanitización de `storage_key` a Production mediante release aprobado.
4. **P1:** establecer baseline visual aprobada y ejecutar comparación de regresión.
5. **P1:** probar Media Kit real: creación, exportación PDF/PPTX, persistencia de URLs y descarga autenticada.
6. **HUMAN GATE:** aprobación explícita para merge a `main` y promoción a Production.

No se modificaron secretos, variables, deployments, roles, grants, datos, ownership ni objetos R2. No se ejecutó DDL/DML. El release continúa **NO-GO**.


## 9. CI posterior al registro y auditoría R2 — 02/12/2026

- CI run `46885469220`: SUCCESS.
- CI Candidate run `46885469318`: validate (audit de dependencias, typecheck, unit tests y build) SUCCESS; Authenticated Preview Smoke · Render Preview FAIL: 8/9 tests pasaron; el login administrativo falla porque el servicio Render Preview no tiene configurados `ADMIN_PASSWORD_HASH` scrypt y `ADMIN_SECRET`. El código falla de forma cerrada y explica la configuración requerida.
- Los jobs dependientes Preview Deployment E2E y Vercel Preview E2E fueron SKIPPED al fallar el smoke de Render Preview.
- QA Deployment E2E · Neon QA seguía RUNNING en el último sondeo.
- Visual QA seguía en el paso de bootstrap de baseline; no se adjudica PASS hasta el resultado final.
- Vercel Preview deployment `dpl_5KQmTXQSBS5sGfAfrorktqAJA7Yp`: READY, commit exacto `19f9b4dfc592c5f463badc5e3634c4dcf7f15c64`. HTTP health 200, Neon Preview conectado, 28 soportes públicos activos/disponibles, sin `storage_key` en metadata pública; admin anónimo 401.

### Cloudflare R2 — solo lectura
La cuenta conectada tiene tres buckets, todos Standard en ubicación ENAM:
- `gc-mediakit-preview`
- `gc-mediakit-qa`
- `gc-storage`

Las consultas de objetos de los buckets `gc-mediakit-preview` y `gc-mediakit-qa` devolvieron arrays vacíos. No se realizaron escrituras ni eliminaciones.

No existe `R2_EXPORTS_BUCKET_NAME` en ningún target Vercel. El código candidato exige esta variable explícita y no usa el bucket compartido como fallback para exportaciones Media Kit. Hay buckets Preview y QA creados, pero falta su vinculación explícita por entorno. No se creó un bucket Production ni se modificaron variables.

### Gate operativo
Para continuar con el E2E autenticado se requiere configurar directamente en Render Preview `ADMIN_PASSWORD_HASH` (formato scrypt) y `ADMIN_SECRET`, y sincronizar las credenciales QA mediante el canal seguro de operación. No solicitar ni recibir secretos en el chat. La separación/rotación de secretos compartidos en Vercel y la retirada de `ADMIN_PASSWORD` legado requieren aprobación operativa. No se modificaron variables ni secretos.

## 10. Resultado final de workflows — HEAD `c9287bcb44e32180c78f42ca5bc32a5df38c59a8`

Sondeo final de los workflows asociados al HEAD auditado:

| Workflow/job | Run / Job | Resultado | Evidencia |
|---|---:|---|---|
| CI | `46886117967` | SUCCESS | lint, typecheck, tests, build y auditoría |
| CI Candidate · validate | `46886117838` / `143477629320` | SUCCESS | dependency audit, typecheck, unit tests y build |
| Visual QA | `46886117705` / `143477667309` | SUCCESS | 150 tests passed, 2 skipped; no cambios a snapshots existentes |
| Authenticated Preview Smoke · Render Preview | `143477993476` | FAILURE | 8/9 tests pasan; el login falla porque el runtime Render no tiene `ADMIN_PASSWORD_HASH` scrypt y `ADMIN_SECRET`. Las credenciales E2E del repositorio sí están presentes, pero no configuran la autenticación del servidor |
| QA Deployment E2E · Neon QA | `143477993362` | FAILURE | 8 tests pasan y 4 fallan; los fallos dependen del login administrativo en Render QA, con timeout esperando `/dashboard` |
| Preview Deployment E2E · Neon Preview | — | SKIPPED | dependía del smoke autenticado Render Preview |
| Vercel Preview E2E · Neon Preview | — | SKIPPED | dependía de Preview Deployment E2E |

### Interpretación de Visual QA

El workflow completó dos ejecuciones Playwright de 152 casos: 150 passed y 2 skipped en cada ejecución. También verificó que los snapshots ya versionados no se modificaron. Sin embargo, el propio workflow identifica esta ejecución como **baseline bootstrap**: generó únicamente snapshots faltantes. Por tanto, el resultado es PASS del workflow y de las pruebas, pero todavía no acredita comparación de regresión contra una baseline visual aprobada.

### Deployment Vercel Preview

- Deployment: `dpl_9LzQ89kvHWsYb3LZ33JhU4T95PDA`.
- Estado: READY.
- Commit: `c9287bcb44e32180c78f42ca5bc32a5df38c59a8`.
- URL: https://grupo-comunicarte-refactoring-d6k9fp32c-popnegros-projects.vercel.app
- `GET /api/health`: HTTP 200, DB connected, Neon Preview branch `br-muddy-cell-au64infb`, commit esperado.
- `GET /api/supports`: HTTP 200, 28 soportes activos y disponibles; metadata pública sin `storage_key`.
- `GET /api/admin/supports` sin token: HTTP 401.

### Estado de PR y decisión

PR #90 permanece OPEN, base `main`, head `pmv-validation-candidate`, sin merge. En la última lectura GitHub informa 729 commits, 181 archivos cambiados y HEAD `c9287bcb44e32180c78f42ca5bc32a5df38c59a8`. El tamaño y antigüedad del delta requieren revisión de alcance antes de cualquier merge.

**NO-GO se mantiene.** No hay corrección de código segura que pueda suplir los secretos operativos ausentes. Se requiere provisionar de forma segura `ADMIN_PASSWORD_HASH` y `ADMIN_SECRET` en Render Preview y en el entorno QA correspondiente, y asegurar que el usuario/contraseña E2E coincidan con el hash del entorno. No compartir secretos en chat. No se cambió ninguna configuración ni se promovió el candidato.
