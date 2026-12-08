# Estado de implementación UX/UI — Grupo Comunicarte OOH

**Rama:** `uxui-evolution-candidate`
**PR:** [#105](https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105)
**Alcance:** implementación incremental de la propuesta `UX-UI-EVOLUTION-PROPOSAL.md`.

## Implementado en esta iteración

### Sistema visual compartido
- Tokens institucionales azul `#173B57`, verde de marca y verde de interacción `#009966`.
- Foco visible unificado en `#009966`; los fondos de acciones con texto blanco usan un verde más oscuro para cumplir contraste AA.
- Botones, campos, badges y estados administrativos con alturas, bordes y jerarquía más consistentes.
- Estados de inventario y gestión mantienen etiqueta textual e iconografía; no se cambia su semántica.
- Se redujeron sombras decorativas y radios excesivos en superficies operativas.

### Administración
- Shell del Dashboard con jerarquía azul institucional, navegación activa verde y grupos de navegación más legibles.
- Dashboard con superficies y KPIs normalizados; se conservan cálculos y datos del endpoint.
- Inventario administrativo con filtros, tabla, acciones y estados visualmente alineados.
- Login con superficie, jerarquía, campos y foco alineados al sistema compartido.

### Inventario y Media Kit
- Toolbar pública de inventario con campos, filtros y foco consistentes.
- Revisión pública de selección Media Kit con jerarquía azul y acciones compartidas.
- Constructor con secciones explícitas para cliente, inversión global, período y soportes; se preserva la separación entre tarifas internas y documentos para el cliente.
- Bandeja de solicitudes y acciones del flujo Media Kit con superficies y estados más consistentes.

## Validaciones ejecutadas

- `npm ci`: PASS.
- `npm run lint` (TypeScript): PASS.
- `npm run test:unit`: 118/118 PASS.
- `npm run build`: PASS.
- `npm run check:bundle`: PASS; bundle dentro de los presupuestos del PMV.
- Playwright Dashboard responsive + solicitudes + accesibilidad del constructor: 10/10 PASS.
- Playwright inventario + selección + flujo de Media Kit: 42/42 PASS.
- Playwright accesibilidad crítica para `/mediakits`, `/dashboard`, `/dashboard/solicitudes` y `/dashboard/mediakits/nuevo`, desktop y móvil: 8/8 PASS.
- Playwright Login desktop/móvil + axe: 2/2 PASS.
- Suite visual completa: 154 PASS, 2 SKIP (intencionales ya presentes en los escenarios Coming Soon), 0 FAIL; 156 casos en Chromium desktop y móvil.

## Pendiente de esta evolución

- QA autenticado contra despliegue de Preview con credenciales E2E configuradas.
- Revisión visual autenticada de editor, preview y reserva de soportes en todos los viewports.
- Completar la normalización visual del detalle lateral del Media Kit, estados de exportación/entrega y componentes secundarios restantes.
- Revisar accesibilidad manual con teclado y lector de pantalla, además del análisis automatizado.
- QA de consola y regresión visual completa contra una baseline aprobada.
- Revisión independiente del PR antes de cualquier merge.

## Límites respetados

No se modificaron Neon, Production, DNS, disponibilidad, ownership, asignaciones de tenant, pricing, integraciones, credenciales ni reglas comerciales. No se generaron ni enviaron comunicaciones reales. El PR permanece en borrador y no se realizó merge.
