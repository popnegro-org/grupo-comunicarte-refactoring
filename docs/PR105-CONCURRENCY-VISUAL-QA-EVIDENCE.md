# Evidencia de cierre — PR #105

Fecha de auditoría: 2026-12-15  
Código auditado: `5e4bd5722389996392507a0003eb79083567d344` (`5e4bd57`)  
Rama: `uxui-evolution-candidate`  
Base: `pmv-validation-candidate` (`a85cfc32adfd4d978618efcb7c329d7e33ff48ff`)  
PR: https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105

> Esta evidencia describe el código del SHA indicado. La actualización documental genera un commit posterior y no cambia el resultado de QA del código auditado.

## 1. CI y E2E del HEAD auditado

- CI `49533083161`: SUCCESS.
  - Lint/typecheck: PASS.
  - Unit tests: 121/121 PASS.
  - Build: PASS.
  - Bundle budget: PASS.
- CI Candidate `49533083187`: SUCCESS.
  - Validación: PASS.
  - Preflight Vercel Preview/Neon Preview: PASS.
  - E2E autenticado: 14/14 PASS.
  - El preflight verificó la rama aislada de Neon, catálogo público de 28 soportes, exclusión de `mza-trad-16` y rechazo anónimo de endpoints administrativos/precios.
  - Los jobs alternativos Neon QA, Render Preview y otros smokes quedaron SKIPPED; no se contabilizan como aprobados.
- Vercel Preview: READY, deployment `dpl_7TLdb4ZamKXGZQvrpmRxSEmvPFbz`.
  - URL: https://grupo-comunicarte-refactoring-1h6ugof0g-popnegros-projects.vercel.app
  - SHA desplegado: `5e4bd5722389996392507a0003eb79083567d344`.

## 2. Visual QA — FAIL

Ejecución: [49533083141](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49533083141)  
Job: `152502244932`  
Artefacto: [visual-qa-report](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49533083141/artifacts/16876467158)

Resultado: **161 PASS / 5 FAIL / 2 SKIP**.

Fallos de comparación visual contra snapshots comprometidos:

1. `inventory-catalog-desktop.png`.
2. `inventory-catalog-mobile.png`.
3. `inventory-map-responsive.png` (mobile).
4. `inventory-card-selected.png` (desktop).
5. `inventory-card-selected.png` (mobile).

No se alteraron snapshots, umbrales, tolerancias ni assertions. El diff acumulado del PR contiene 61 archivos y **0 PNG modificados**. No se debe declarar Visual QA PASS hasta resolver las diferencias mediante cambios de interfaz compatibles con la baseline o una decisión explícita de producto sobre el cambio visual y su baseline.

## 3. Auditoría Media Kit — bloqueo funcional/documental

Archivos inspeccionados:

- `src/lib/adminMediaKitExport.ts`
- `tests/unit/mediakit-export.test.ts`
- `src/pages/dashboard/DashboardMediaKitBuilder.tsx`
- `src/server/mediakitExports.ts`
- `src/server/mediakitManagementService.ts`

Hallazgos:

- `loadAssets` obtiene `logo` y `supportRasters`, pero `makePdf` solo consume `resolved`; no incrusta el logotipo ni las imágenes de los soportes.
- Las tarjetas PDF dibujan una vista genérica `VISTA PREVIA`, no una fotografía del soporte.
- PDF y PPTX incluyen una composición geométrica esquemática en la sección de ubicaciones. No es un mapa geográfico verificado.
- Se conservan textos de plantilla sin completar, por ejemplo objetivo, fechas y condiciones; también existen fallbacks como `[Ubicación]` y `[Medidas]`.
- PPTX incorpora los raster disponibles en las tarjetas, pero la sección territorial continúa siendo esquemática.
- Los tests actuales comprueban estructura, número de páginas/diapositivas, proporción y privacidad de precios internos; no verifican incrustación de imágenes, ausencia de placeholders ni la naturaleza del mapa.

Criterio de corrección: no inventar ubicaciones, coordenadas, medidas, fechas, disponibilidad ni condiciones comerciales. Los datos ausentes deben excluirse o identificarse explícitamente como pendientes. Solo usar un mapa geográfico cuando existan coordenadas verificadas; en caso contrario, retirar el mapa o rotularlo inequívocamente como ilustrativo.

No se modificó el exportador durante esta auditoría.

## 4. Revisión independiente y QA manual

- Reviewer solicitado: `smartweb-pmv`.
- Reviews formales: ninguna.
- Threads de revisión: ninguno.
- QA manual pendiente: mapa, detalle, editor, preview y reserva en viewports representativos; recorrido de teclado/lector de pantalla; inspección de consola en happy path autenticado.

## 5. Integridad y restricciones

- La fuente primaria del inventario continúa siendo los PDFs del proyecto.
- El preflight del HEAD auditado confirma 28 soportes en el catálogo público y excluye `mza-trad-16`.
- El diff del PR contiene 0 PNG modificados.
- No se modificaron `main`, Production, datos productivos de Neon, secretos ni configuración de producción.
- No se realizaron operaciones destructivas ni comunicaciones reales.

## 6. Estado de release

**Draft / NO-GO.**

No fusionar PR #105 a `main` ni promover a Production. El cierre requiere resolver la regresión visual, corregir/validar el contenido del Media Kit, completar QA manual y obtener revisión independiente formal. La autorización humana de merge y promoción sigue siendo obligatoria.
