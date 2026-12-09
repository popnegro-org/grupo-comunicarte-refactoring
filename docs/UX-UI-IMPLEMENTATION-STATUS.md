# Estado de implementación UX/UI — Grupo Comunicarte OOH

**Rama:** `uxui-evolution-candidate`  
**PR:** [#105](https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105) — Draft  
**Base:** `pmv-validation-candidate`  
**Última revisión de código:** 9 dic 2026 · commit `3ba5a84dc8873a06e85702705951ae494629c00d`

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
- Detalle lateral de soporte actualizado: ID canónico, plaza, formato, disponibilidad, datos técnicos existentes, ubicación, información y acción contextual.
- Pestañas del detalle con relaciones ARIA, foco visible, navegación por teclado (flechas, Inicio y Fin) y desplazamiento horizontal en pantallas estrechas.
- El detalle no completa métricas ni características ausentes con estimaciones.

### Administración y Media Kit
- Shell y navegación administrativa, Dashboard/KPIs, tabla y filtros de inventario y Login.
- Bandeja de solicitudes, constructor y flujo administrativo de Media Kit con cliente, soportes, período, inversión global y separación de tarifas internas.
- El documento del cliente mantiene el importe global aprobado; las tarifas internas no se exponen como líneas comerciales.
- Estados de exportación y entrega preservan la distinción entre generar, descargar y registrar entrega.

## Validaciones verificadas antes de los últimos cambios de detalle

- `npm ci`, TypeScript/lint, unit tests 118/118, build y bundle budget: PASS.
- Visual QA: 154 PASS, 2 SKIP intencionales, 0 FAIL.
- E2E autenticado contra Vercel Preview: 13/13 PASS.
- Exportación PDF y PPTX, persistencia, descargas autenticadas e integridad SHA-256: PASS.
- Registro de entrega y evento de auditoría: PASS.
- Fixture sintético de QA restaurado a `draft`; no se modificaron datos comerciales reales.
- Evidencia E2E: [CI Candidate 48223616297](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48223616297).
- Evidencia Visual QA: [Visual QA 48223616363](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48223616363).

**Importante:** esos resultados corresponden al commit anterior a la última actualización del panel de detalle y las pestañas. La ejecución CI Candidate posterior asociada a los nuevos cambios quedó cancelada; no se atribuye PASS a los cambios más recientes hasta repetir CI y Visual QA.

## Estado operativo de Preview

- Neon Preview: branch `br-lively-field-aul0b0ou`; no se modificó Production.
- Catálogo API: 28 soportes documentados.
- `mza-trad-16`: archivado y excluido del catálogo público en Preview; se conserva el registro y su histórico.
- R2 Preview: buckets `gc-mediakit-preview` y `gc-mediakit-preview-exports`; credenciales y variables limitadas a Preview de `uxui-evolution-candidate`.
- Medios: 33/33 referencias firmadas; 32/32 miniaturas respondieron correctamente; endpoint de video con tipo de contenido esperado.
- PDF/PPTX: persistencia y descarga autenticadas verificadas en E2E.
- No se reutilizaron credenciales ni buckets de Production.

## Pendiente para declarar cierre

1. Repetir CI Candidate, CI y Visual QA sobre el HEAD actual; resolver cualquier regresión.
2. QA visual manual autenticado del mapa, panel de detalle, editor, preview y reserva en viewports 320, 360, 390, 414, 768, 1024, 1280 y 1440 px.
3. QA manual de teclado y lector de pantalla en el flujo público completo y en administración.
4. Revisar errores de consola del happy path, distinguiéndolos de respuestas negativas esperadas de pruebas de seguridad.
5. Comparación visual con baseline aprobada.
6. Obtener revisión independiente de `smartweb-pmv`; al último chequeo no había reviews formales ni threads.

## Límites respetados

No se cambian disponibilidad, ownership, tenant, pricing, reglas comerciales ni datos productivos. No se modifican `main`, Production ni DNS. No se envían comunicaciones reales. El PR permanece Draft; NO-GO para merge hasta completar QA, revisión independiente y autorización humana.
