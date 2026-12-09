# Estado de implementación UX/UI — Grupo Comunicarte OOH

**Rama:** `uxui-evolution-candidate`  
**PR:** [#105](https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105) — Draft  
**Base:** `pmv-validation-candidate`  
**Última actualización:** 9 dic 2026 · QA automatizado del HEAD `e5fee4453bacce79559d5576b45ce7fd260025be`; ajustes SEO posteriores en curso de validación.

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
- La ruta `/novedades` conserva su estado vacío para navegación directa, pero se excluye del sitemap para no recomendar indexación de contenido sin publicaciones.

### Administración y Media Kit
- Shell y navegación administrativa, Dashboard/KPIs, tabla y filtros de inventario y Login.
- Bandeja de solicitudes, constructor y flujo administrativo de Media Kit con cliente, soportes, período, inversión global y separación de tarifas internas.
- El documento del cliente mantiene el importe global aprobado; las tarifas internas no se exponen como líneas comerciales.
- Estados de exportación y entrega preservan la distinción entre generar, descargar y registrar entrega.
- Descargas y eliminaciones de exportaciones exigen la clave R2 determinística correspondiente al Media Kit y formato solicitado.

## QA automatizado verificado sobre HEAD `e5fee4453bacce79559d5576b45ce7fd260025be`

- CI [48230642092](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48230642092): PASS — lint/typecheck, unit tests, build y bundle budget.
- CI Candidate [48230642175](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48230642175): PASS — preflight aislado y Playwright E2E autenticado **13/13 PASS**.
- Visual QA [48230642312](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48230642312): PASS — **154 PASS / 2 SKIP**, sin modificación de snapshots.
- Responsive smoke: 8 anchos — 320, 360, 390, 414, 768, 1024, 1280 y 1440 px.
- E2E cubre guardado de Media Kit, persistencia y recuperación de PDF/PPTX, integridad SHA-256, auditoría de entrega y limpieza del fixture sintético.
- Preflight Preview: Neon branch `br-lively-field-aul0b0ou`, 28 soportes documentados, `mza-trad-16` excluido y endpoints administrativos privados con 401 anónimo.
- Evidencia E2E: [artefacto 16248673851](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48230642175/artifacts/16248673851).
- Evidencia Visual QA: [artefacto 16249563626](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48230642312/artifacts/16249563626).

## Integridad de datos y entornos

- Neon Preview: branch `br-lively-field-aul0b0ou`; catálogo público con 28 soportes documentados.
- `mza-trad-16`: archivado y excluido del catálogo público en Preview; se conserva el registro y su histórico.
- R2 Preview: buckets `gc-mediakit-preview` y `gc-mediakit-preview-exports`; sin reutilizar credenciales ni buckets productivos.
- 33 objetos multimedia activos copiados y verificados por tamaño/ETag; origen conservado sin modificaciones.
- 33/33 endpoints de medios devuelven URL firmada; 32/32 miniaturas validadas; video MP4 con tipo de contenido esperado.
- No se modificaron disponibilidad, ownership, tenant, pricing, reglas comerciales ni datos de Production.

## Pendiente para declarar cierre

1. Repetir CI, CI Candidate y Visual QA después de los últimos cambios SEO del sitemap y su prueba.
2. QA visual manual autenticado del mapa, panel de detalle, editor, preview y reserva en viewports 320, 360, 390, 414, 768, 1024, 1280 y 1440 px.
3. QA manual de teclado y lector de pantalla en el flujo público completo y en administración.
4. Inspección manual de consola en el happy path autenticado, distinguiendo respuestas negativas esperadas de pruebas de seguridad.
5. Comparación visual con baseline aprobada; los snapshots versionados constituyen una regresión automatizada, no aprobación visual independiente.
6. Revisión formal independiente de `smartweb-pmv`; al último chequeo no había reviews formales ni threads.
7. Verificación directa del deployment en Vercel: el último intento de consulta del conector devolvió 403, aunque GitHub reporta el check Vercel en SUCCESS y la ejecución CI Candidate validó el Preview.

## Límites

El PR permanece Draft y NO-GO para merge hasta completar las verificaciones manuales, obtener revisión independiente y recibir autorización humana. No se modifican `main`, Production, DNS ni se envían comunicaciones reales.
