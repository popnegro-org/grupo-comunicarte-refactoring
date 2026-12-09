# Estado de implementación UX/UI — Grupo Comunicarte OOH

**Rama:** `uxui-evolution-candidate`  
**PR:** [#105](https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105) — Draft  
**Base:** `pmv-validation-candidate`  
**Último código de aplicación probado:** `15f15649c59bcbaeaf621f3a2ad2f1ef992cb414`. Los commits posteriores de esta rama solo actualizan documentación y no cambian la aplicación.

## Implementado

### Sistema visual compartido
- Tokens institucionales: azul `#173B57`, verde de marca y verde de interacción `#009966`.
- Componentes compartidos para botones, campos, badges, estados y foco visible.
- Contraste de acciones, bordes y superficies operativas más consistentes; sombras y radios decorativos reducidos.
- Respeto por `prefers-reduced-motion`.

### Sitio público e inventario
- Inicio, soluciones, navegación y contacto con lenguaje OOH/DOOH/LED móvil y cobertura Mendoza/Buenos Aires.
- Toolbar pública de inventario, filtros, búsqueda, selección de vista mapa/catálogo y selección persistente para Media Kit.
- Grilla de tarjetas responsive con formato, ubicación, estado, recursos multimedia y datos técnicos disponibles.
- Detalle lateral de soporte: ID canónico, plaza, formato, disponibilidad, datos técnicos existentes, ubicación, información y acción contextual.
- Pestañas del detalle con relaciones ARIA estables, foco visible y navegación por teclado (flechas, Home y End).
- El detalle no completa métricas ni características ausentes con estimaciones.
- `/novedades` conserva su estado vacío para navegación directa, pero se excluye del sitemap.

### Administración y Media Kit
- Shell y navegación administrativa, Dashboard/KPIs, tabla y filtros de inventario y Login.
- Bandeja de solicitudes, constructor y flujo administrativo de Media Kit con cliente, soportes, período, inversión global y separación de tarifas internas.
- El documento del cliente mantiene el importe global aprobado; las tarifas internas no se exponen como líneas comerciales.
- Estados de exportación y entrega preservan la distinción entre generar, descargar y registrar entrega.
- Descargas y eliminaciones de exportaciones exigen la clave R2 determinística correspondiente al Media Kit y formato solicitado.

## QA automatizado verificado

Runs ejecutados sobre el código de aplicación del candidato y repetidos en HEAD `15f15649c59bcbaeaf621f3a2ad2f1ef992cb414`:

- CI [48348835825](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48348835825): **PASS** — lint/typecheck, unit tests, build y bundle budget.
- CI Candidate [48348835797](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48348835797): **PASS** — preflight aislado y Playwright E2E autenticado **13/13 PASS**.
- Visual QA [48348835845](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48348835845): **PASS — 154 PASS / 2 SKIP**. Los 156 tests finalizaron; no se modificaron snapshots.
- Responsive smoke automatizado: 8 anchos — 320, 360, 390, 414, 768, 1024, 1280 y 1440 px. Esto no equivale a aprobación visual manual.
- E2E cubre guardado de Media Kit, persistencia y recuperación de PDF/PPTX, integridad SHA-256, auditoría de entrega y limpieza del fixture sintético.
- Preflight Preview: Neon branch `br-lively-field-aul0b0ou`, 28 soportes documentados, `mza-trad-16` excluido y endpoints administrativos privados con 401 anónimo.
- Evidencia E2E: [artefacto 16306846267](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48348835797/artifacts/16306846267).
- Evidencia Visual QA actual: [artefacto 16308756344](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48348835845/artifacts/16308756344).

## Integridad de datos y entornos

- Neon Preview: branch `br-lively-field-aul0b0ou`; catálogo público con 28 soportes documentados.
- `mza-trad-16`: archivado y excluido del catálogo público en Preview; se conserva el registro y su histórico.
- R2 Preview: buckets `gc-mediakit-preview` y `gc-mediakit-preview-exports`; sin reutilizar credenciales ni buckets productivos.
- 33 objetos multimedia activos copiados y verificados por tamaño/ETag; origen conservado sin modificaciones.
- 33/33 endpoints de medios devuelven URL firmada; 32/32 miniaturas validadas; video MP4 con tipo de contenido esperado.
- No se modificaron disponibilidad, ownership, tenant, pricing, reglas comerciales ni datos de Production.

## Pendientes reales para declarar cierre

1. **QA visual manual autenticado:** revisar mapa, panel de detalle, editor, preview y reserva en los 8 viewports indicados. Las capturas y snapshots automatizados son evidencia de regresión, no una aprobación visual independiente.
2. **Accesibilidad manual:** recorrer con teclado y lector de pantalla el flujo público completo y administración. La navegación de pestañas del detalle sí tiene cobertura automatizada; el recorrido completo no.
3. **Consola del navegador:** inspeccionar el happy path autenticado y clasificar errores, warnings y respuestas negativas esperadas. El análisis automatizado de Vercel previo identificó rechazos esperados de pruebas negativas; no sustituye DevTools. En esta continuación, la API de observabilidad de Vercel devolvió 403, por lo que no se pudo ampliar la inspección.
4. **Revisión independiente:** no hay reviews formales ni threads en PR #105; falta la revisión de `smartweb-pmv`. No se envió recordatorio ni comunicación real.

## Bloqueos y límites

- Se intentó reabrir el escritorio de QA existente, pero Vercel indicó que esa sesión ya no existe. No se creó otra sesión facturable ni se simuló una validación manual.
- PR #105 permanece Draft y NO-GO para merge hasta completar QA manual, revisión independiente y recibir autorización humana.
- No se modifican `main`, Production, DNS, disponibilidad, ownership, tenant, pricing ni se envían comunicaciones reales.


## Iteración adicional — cobertura automatizada de accesibilidad
- Se incorporó `@axe-core/playwright` en `tests/visual/coming-soon.spec.ts` para analizar la página comercial contra tags WCAG 2.1 A/AA.
- Commit: `b5ae8c61ea5f6a7dc597003390fad5d014eab925`.
- **Estado:** pendiente de ejecución CI/Preview en el nuevo HEAD. No se declara aprobado ni se reemplaza el recorrido manual con lector de pantalla.
- El commit agrega 10 líneas de prueba y no modifica código de producción.
