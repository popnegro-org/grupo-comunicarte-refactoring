# Evidencia de cierre — PR #105

Fecha de verificación: 2026-12-15  
Rama: `uxui-evolution-candidate`  
HEAD auditado: `c2ae03d4c73e701690428763bc636f4f1c75c495`  
Base del PR: `a85cfc32adfd4d978618efcb7c329d7e33ff48ff`  
PR: https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105

## 1. Concurrencia de clientes y exportaciones Media Kit

- `saveMediaKit` serializa la resolución/creación de cliente mediante advisory transaction lock por tenant + email normalizado.
- Las nuevas exportaciones PDF/PPTX usan claves R2 inmutables/versionadas.
- El reemplazo de exportación bloquea la fila del Media Kit y persiste metadatos transaccionalmente.
- La eliminación desvincula la clave en DB bajo lock y elimina el objeto R2 después del commit.
- Se mantiene compatibilidad de lectura/eliminación para claves legacy determinísticas.
- E2E de dos altas simultáneas para el mismo tenant/email: PASS en la ejecución documentada anteriormente.
- Verificación anterior en Neon Preview: dos Media Kits de QA archivados y una sola fila de cliente para `qa-client-lock@example.invalid`.
- E2E anterior de reemplazo concurrente PDF, descarga final y verificación SHA-256: PASS.

Estos resultados corresponden a las ejecuciones previas documentadas; no se atribuyen automáticamente al HEAD actual.

## 2. Baselines y regresión visual

- Los PNG de referencia originales se preservan sin modificaciones en el árbol de la rama.
- La comparación del diff acumulado de PR contra su base confirma **0 archivos PNG modificados** (61 archivos totales).
- Decisión de alcance: **no incorporar, regenerar, reemplazar ni versionar snapshots nuevos** como parte de este PR. Los baselines existentes son referencias de regresión y no se alteran para convertir diferencias visuales en PASS.
- La ejecución histórica Visual QA `49450518443` obtuvo 164 PASS / 2 FAIL / 2 SKIP. Los dos fallos identificados fueron diferencias de geometría/espaciado en `inventory-catalog-desktop.png` y `inventory-card-selected.png`. No se relajaron umbrales ni assertions.
- La ejecución Visual QA para HEAD `c2ae03d` es [49532313827](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49532313827). En la última consulta seguía `in_progress`, comparando el candidato con sus snapshots committed. No se declara PASS ni FAIL hasta que termine.

## 3. CI, E2E y Preview del HEAD actual

- CI para `c2ae03d`: SUCCESS.
- CI Candidate para `c2ae03d`: validación y job UX/UI Vercel Preview E2E · Neon Preview SUCCESS; el E2E autenticado reportó 14/14 PASS en esa ejecución.
- Los jobs QA Deployment E2E · Neon QA, Authenticated Preview Smoke · Render Preview, Preview Deployment E2E · Neon Preview y Vercel Preview E2E · Neon Preview quedaron SKIPPED. No se contabilizan como pruebas aprobadas.
- Vercel Preview del HEAD actual: [deployment](https://vercel.com/popnegros-projects/grupo-comunicarte-refactoring/dpl_5ZANzphe7RVyTWrL46oDPfsjKKDL), READY. URL: https://grupo-comunicarte-refactoring-73rke69zb-popnegros-projects.vercel.app.
- El deployment informa commit `c2ae03d4c73e701690428763bc636f4f1c75c495`.

## 4. Hallazgos funcionales pendientes

- En `makePdf`, `loadAssets(supports)` devuelve `resolved`, `logo` y `supportRasters`, pero el PDF solo consume `resolved`; las imágenes de soportes y el logotipo no se incorporan.
- Las tarjetas PDF muestran una vista genérica “VISTA PREVIA” y pueden presentar placeholders como `[Ubicación]` y `[Medidas]`.
- La página de ubicaciones PDF es un esquema ilustrativo, no un mapa geográfico verificado.
- El PPTX sí incorpora los raster de soportes disponibles; la auditoría del PDF no debe extrapolarse al PPTX.
- No se debe completar información comercial ausente con datos inventados. Los campos no confirmados deben identificarse como pendientes o excluirse del documento final.
- Queda pendiente verificar el teléfono estructurado del sitio contra una fuente institucional vigente.

## 5. Revisión y estado de release

- PR #105 permanece abierto y Draft.
- No hay reviews formales ni threads de revisión registrados en la última consulta.
- Revisión independiente pendiente.
- QA manual restante: mapa, panel de detalle, editor, preview y reserva en viewports representativos; accesibilidad por teclado/lector de pantalla; consola del navegador.
- **NO-GO para merge** hasta que Visual QA del HEAD actual termine, se resuelvan o acepten explícitamente los hallazgos funcionales/visuales, y se complete revisión independiente y QA manual.
- No se hizo merge a `main`, no se promovió Production y no se modificó Neon.

## 6. Política de evidencia

No se modifican snapshots, baselines, tolerancias ni assertions para forzar resultados verdes. Cada estado PASS/SKIP/FAIL debe conservar su significado. Las ejecuciones anteriores se identifican como históricas y no sustituyen la validación del HEAD actual.
