# Evidencia de cierre — PR #105

Fecha de verificación: 2026-12-15  
Rama: `uxui-evolution-candidate`  
HEAD auditado: `0078c0e8fec8a315fdf97da1878ae3cb0bb6e998`  
PR: https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105

## 1. Concurrencia de clientes y exportaciones Media Kit

- `saveMediaKit` serializa la resolución/creación de cliente mediante advisory transaction lock por tenant + email normalizado.
- Las nuevas exportaciones PDF/PPTX usan claves R2 inmutables/versionadas.
- El reemplazo de exportación bloquea la fila del Media Kit y persiste metadatos transaccionalmente.
- La eliminación desvincula la clave en DB bajo lock y elimina el objeto R2 después del commit.
- Se mantiene compatibilidad de lectura/eliminación para claves legacy determinísticas.
- E2E de dos altas simultáneas para el mismo tenant/email: PASS.
- Verificación en Neon Preview: dos Media Kits de QA archivados y una sola fila de cliente para `qa-client-lock@example.invalid`.
- E2E de reemplazo concurrente PDF, descarga final y verificación SHA-256: PASS.
- CI [49428159241](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49428159241): SUCCESS; lint/typecheck, 121 unit tests, build, bundle budget y auditoría de dependencias.
- CI Candidate [49428159209](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49428159209): validate y E2E autenticado SUCCESS; 14/14 E2E PASS. Artefacto: [16826044077](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49428159209/artifacts/16826044077).

## 2. Baselines y regresión visual

Los PNG committed existen en:
- `tests/visual/__snapshots__/chromium-desktop/inventory.spec.ts/inventory-catalog-desktop.png`
- `tests/visual/__snapshots__/chromium-desktop/inventory.spec.ts/inventory-card-selected.png`

La ejecución [Visual QA 49428159346](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49428159346) produjo el artefacto [16827239595](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49428159346/artifacts/16827239595), que incluye expected, actual, diff, trazas y el conjunto de snapshots committed.

Resultado: **164 PASS, 2 FAIL, 2 SKIP**. Los únicos fallos son:
1. `inventory-catalog-desktop.png`: 16.706 píxeles distintos (2%). El cambio visible incluye padding interno de 16 px, etiqueta técnica `Tipo / material` y geometría actual de las tarjetas.
2. `inventory-card-selected.png`: snapshot esperado 414×563, captura actual 414×555. El estado seleccionado actual usa el tratamiento verde `En el Media Kit`, frente al botón rojo `Quitar` del snapshot anterior.

Las diferencias fueron inspeccionadas en las imágenes `expected`, `actual` y `diff` del artefacto. No se relajaron umbrales ni assertions. La captura actual de ambos casos está disponible en el artefacto citado.

**Pendiente:** incorporar las dos capturas PNG actuales como snapshots versionados y repetir Visual QA. Aunque la API Git permite crear blobs binarios en base64, las herramientas disponibles no exponen un puente de transferencia desde el archivo local del artefacto hacia ese argumento. Por ello, no se afirma que los snapshots hayan sido actualizados. No se reemplazaron por imágenes reconstruidas ni se modificaron las pruebas para forzar un PASS.

## 3. Preview

- Vercel deployment del HEAD de documentación `ce8130c334d913720a2da9e298ab94b755a31a6d`: [dpl_6vmmorDHGwY7JkrTUGfTzufyu1x3](https://vercel.com/popnegros-projects/grupo-comunicarte-refactoring/6vmmorDHGwY7JkrTUGfTzufyu1x3), **READY**.
- Alias de rama: https://grupo-comunicarte-refactoring-git-uxu-47dad8-popnegros-projects.vercel.app.
- Este deployment contiene el mismo código de aplicación que el HEAD funcional auditado; los commits posteriores solo actualizan documentación.

## 4. Estado de release

- PR #105 permanece Draft y abierto.
- No se hizo merge a `main`.
- No se promovió ni modificó Production.
- Revisión independiente solicitada a `smartweb-pmv`; al momento de la consulta no había reviews registradas.
- **NO-GO para merge** hasta versionar los snapshots revisados, obtener Visual QA PASS y completar revisión independiente y QA manual restante.
