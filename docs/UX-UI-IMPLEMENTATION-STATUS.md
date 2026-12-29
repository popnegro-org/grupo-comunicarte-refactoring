# Estado de implementación UX/UI — Grupo Comunicarte OOH

**Rama:** `uxui-evolution-candidate`  
**PR:** [#105](https://github.com/popnegro-org/grupo-comunicarte-refactoring/pull/105) — Draft  
**Base:** `main`  
**HEAD auditado histórico:** `2be7209699a8d372a0da05da07eda3a815a5c101` (28/12/2026). Ver revalidación final del 29/12/2026 al final de este documento. Los resultados de CI, E2E y Visual QA se registran por SHA; los historiales anteriores de este documento no describen necesariamente el estado del HEAD actual.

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
- `/novedades` contiene tres bloques editoriales identificados como contenido de muestra; permanece fuera del sitemap mientras no sean publicaciones oficiales.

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
- **Estado:** PASS en Visual QA [48372706613](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48372706613): 156 passed, 2 skipped. La prueba corre en la página comercial; no reemplaza el recorrido manual con lector de pantalla.
- El commit agrega 10 líneas de prueba y no modifica código de producción.


## Revalidación de cierre — HEAD `8b4b6b51b55ff924e66d06658831900057d9e944`

- CI [48372706749](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48372706749): **SUCCESS**.
- CI Candidate [48372706769](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48372706769): **SUCCESS**; preflight Preview aislado y Playwright E2E autenticado **13/13 PASS**. Artefacto [16318741336](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48372706769/artifacts/16318741336).
- Visual QA [48372706613](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48372706613): **SUCCESS — 156 PASS / 2 SKIP**. Incluye la auditoría automatizada Axe WCAG 2.1 A/AA de la página comercial. No se modificaron snapshots.
- Comparación GitHub entre `15f15649c59bcbaeaf621f3a2ad2f1ef992cb414` y este HEAD: solo cambios en `docs/UX-UI-IMPLEMENTATION-STATUS.md` y `tests/visual/coming-soon.spec.ts`; no cambió el código de aplicación.
- Preview usado por el E2E: [deployment candidato](https://grupo-comunicarte-refactoring-git-uxu-47dad8-popnegros-projects.vercel.app). El preflight confirmó branch Neon Preview esperada, 28 soportes públicos, soporte archivado oculto y pricing privado.

**Pendientes que permanecen:** QA visual manual autenticado en los 8 viewports, recorrido manual completo de teclado/lector de pantalla, inspección DevTools de consola y revisión independiente formal. La prueba Axe de la página comercial no sustituye esos controles ni audita todas las rutas.


## Refinamiento incremental basado en Stitch — 09/12/2026

**Commit:** `e61190134480910e634ed74de3440f4829b9c11a`.

Se utilizaron las pantallas exportadas de Stitch como referencia visual, sin reemplazar páginas ni alterar la arquitectura existente.

### Ajustes implementados
- Escala compartida: Hero display 32/40/48 px; títulos de página 28/36/40 px; títulos de sección 24/28/32 px; eyebrows 12 px.
- Home: H1 ajustado a 32 px en mobile y 48 px desde tablet; eyebrow más legible. Se conserva el hero existente, su imagen, contenido y CTAs.
- Inventario: títulos de tarjetas ajustados a 16 px con peso semibold; se preservan datos, estados, acciones y estructura de cards.
- Snapshots de inventario actualizados para desktop y mobile como referencia visual intencional del cambio.
- Se agregó una prueba de escala tipográfica para Home y heroes interiores en 320, 390, 768 y 1440 px.
- La auditoría Axe del catálogo ahora espera a que termine la transición de página antes de medir contraste, evitando falsos positivos por captura durante la animación.

### Validación local sobre la rama candidata
- `npm run lint`: PASS.
- `npm run test:unit`: **118/118 PASS**.
- `npm run build`: PASS.
- `npm run check:bundle`: PASS; 407.39 KiB gzip total, dentro del presupuesto de 450 KiB.
- Home/navigation y escala tipográfica: **12/12 PASS**.
- Inventario público, mapa, cards, filtros y Axe desktop/mobile: **28/28 PASS**.
- Dashboard, solicitudes, login, Media Kit builder y editor de soportes: **14/14 PASS**.
- Accesibilidad crítica WCAG 2.1/2.2 AA, desktop: **18/18 PASS**.
- Accesibilidad crítica WCAG 2.1/2.2 AA, mobile: **18/18 PASS**.
- Accesibilidad de navegación y formularios: **10/10 PASS**.
- Fases estéticas y responsive: **8/8 PASS**.

### Workflows GitHub verificados sobre HEAD `1983c293d22c734b65a3447c64ef29952a77b105` (mismo código de aplicación `e611901`)
- CI [48412392821](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48412392821): **SUCCESS** — lint/typecheck, 118 unit tests, build y bundle budget.
- CI Candidate [48412393040](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48412393040): **SUCCESS** — preflight y E2E autenticado de administración contra Neon Preview aislado. Evidencia [16339660545](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48412393040/artifacts/16339660545).
- Visual QA [48412392952](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48412392952): **SUCCESS — 160 PASS / 2 SKIP**. Los 162 tests finalizaron y los snapshots comprometidos se validaron sin regeneración automática. Artefacto [16338772013](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/48412392952/artifacts/16338772013).
- Vercel Preview deployment [dpl_4yz13DoFP9hSyryFiqUDwGANPqJH](https://vercel.com/popnegros-projects/grupo-comunicarte-refactoring/4yz13DoFP9hSyryFiqUDwGANPqJH): **READY**, branch `uxui-evolution-candidate`.
- Smoke público sobre Preview: Home y Soportes con tipografía esperada; Inventario devuelve 28 soportes; sin overflow horizontal en 320, 390, 768, 1280 y 1440 px; mapa muestra marcadores y abre el detalle; consola sin errores JS. `/novedades` muestra 3 bloques de muestra, disclaimer visible y continúa fuera del sitemap.

Estas verificaciones automatizadas y smoke público no reemplazan la revisión visual manual autenticada ni el recorrido manual con lector de pantalla.

### Alcance preservado
- Sin nuevas pantallas ni funcionalidades.
- Sin cambios en API, esquema Neon, datos, autenticación, permisos, pricing o reglas comerciales.
- Sin cambios en `main` ni Production.

### Pendiente
- Mantener QA visual manual autenticado, recorrido con lector de pantalla, inspección DevTools del flujo autenticado y revisión independiente como requisitos pendientes de cierre.


## Iteración de concurrencia y regresión visual — 15/12/2026

**HEAD funcional:** `1a6970b725b520acf176098cafbdbf2df2e950d3` (ver commits posteriores de pruebas y compatibilidad en la rama).

### Concurrencia — cambios implementados

- `saveMediaKit`: serializa la resolución/alta del cliente mediante `pg_advisory_xact_lock(hashtextextended(...))`, con clave normalizada por tenant + email. El lock vive dentro de la transacción y evita que dos solicitudes simultáneas creen clientes duplicados sin imponer una migración única sobre datos históricos.
- Exportaciones PDF/PPTX: cada carga nueva utiliza una clave R2 inmutable y aleatoria por versión. Dos reemplazos concurrentes dejan de sobrescribir los mismos bytes antes de confirmar sus metadatos.
- Eliminación: primero se desvincula la exportación bajo lock de fila y commit; después se elimina de R2 el objeto ya desvinculado. Una carga concurrente utiliza otra clave y no puede ser borrada por la limpieza del objeto anterior.
- Compatibilidad: se siguen aceptando las claves determinísticas heredadas ya persistidas para descargar/eliminar exportaciones existentes. Las nuevas cargas no generan esas claves.
- Se agregó `tests/unit/mediakit-export-concurrency.test.ts`: unicidad de 32 claves, validación de alcance por kit/formato, rechazo de traversal y compatibilidad legacy.

### Validación automatizada

- CI [49425931818](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49425931818): **SUCCESS** — lint/typecheck, **121 unit tests PASS**, build y bundle budget PASS.
- Visual QA [49425931680](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49425931680): ejecución iniciada; comparación de snapshots pendiente de resultado final en el momento de esta actualización.
- CI Candidate [49425931677](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/49425931677): pendiente de inicio/resultado.
- No se ejecutaron cambios de esquema ni datos sobre Neon Preview o Production.

### Revisión de snapshots

Se inspeccionaron visualmente los PNG actuales y los snapshots esperados de los dos casos desktop que habían fallado:
- `inventory-catalog-desktop.png`: el cambio visible corresponde al padding interior de 16 px, etiqueta técnica `Tipo / material` y reducción de altura; coincide con el sistema visual implementado.
- `inventory-card-selected.png`: el estado seleccionado cambió de CTA rojo `Quitar` a estado verde `En el Media Kit`, coherente con la jerarquía y el estado de selección actuales.

La revisión visual confirmó que las diferencias son intencionales, no defectos de runtime. **Pendiente técnico:** incorporar los dos PNG actuales lossless como snapshots versionados en esta rama y repetir Visual QA contra ellos. No se relajaron tolerancias ni se desactivaron assertions.

### Límites de cierre

- Los tests unitarios prueban generación/validación de claves; el bloqueo advisory y las carreras entre operaciones R2 aún requieren un test de integración concurrente autenticado contra Neon Preview/R2 Preview para afirmar cobertura end-to-end de concurrencia.
- Mantener PR #105 Draft y NO-GO hasta cerrar snapshots, ejecutar CI Candidate, completar integración concurrente y recibir review independiente.
- No hubo cambios en `main`, Production, datos comerciales, pricing, ownership, disponibilidad ni credenciales.


## Remediación P1 — 29/12/2026

Rama candidata: `uxui-evolution-candidate` · PR #105 · base `main`.

- **Contraste:** los verdes semánticos de texto/acción pasan a `#005F40` (hover `#004D35`); el indicador de interacción/foco utiliza `#009966`. Se conserva el verde suave como superficie decorativa. Objetivos: WCAG AA para texto normal y 3:1 para indicadores no textuales sobre blanco.
- **Filtros móviles:** el desplegable se define como región no modal (no bloquea el resto de la página), mueve el foco al primer selector al abrir, permite recorrer los controles con Tab, cierra con Escape y devuelve el foco al disparador.
- **Dashboard:** las solicitudes se cargan de forma independiente de los KPIs. Un fallo de `/api/admin/requests` muestra un error local con reintento, sin ocultar el resumen ni confundirse con una bandeja vacía.
- **Regresiones:** Playwright cubre foco/teclado del popover, fallo parcial del Dashboard, recuperación al reintentar y matriz responsive de 360, 390, 414, 768, 800 y 1024 px. La suite WCAG existente audita las rutas críticas y debe pasar en el nuevo HEAD.

La revisión automatizada no sustituye QA visual manual autenticado ni recorrido manual con lector de pantalla. Los snapshots se mantienen intactos; no se regeneran automáticamente. El PR permanece Draft / NO-GO hasta completar CI, Visual QA, E2E y revisión humana.


## Revalidación de remediación P1 — 29/12/2026

**HEAD validado:** `0af8ee2265b35abd41f736a9572d63532b0636e8` · rama `uxui-evolution-candidate` · PR #105 (Draft).

### Cambios verificados
- Contraste: se separan los verdes semánticos de texto/acción del verde de interacción; los textos de disponibilidad del Dashboard usan el token accesible y el toggle de vista utiliza foreground de alto contraste.
- Filtros móviles: popover semánticamente no modal, foco inicial, Escape y restauración del foco al disparador.
- Dashboard: carga parcial de KPIs y solicitudes independiente; fallo de solicitudes visible con reintento, sin confundir error con bandeja vacía.
- Interacciones: fixture determinística del catálogo para filtros y selección en Media Kit.
- Snapshots: no se regeneraron ni sobrescribieron.

### Resultados de CI y QA sobre el SHA exacto
- CI [52438149367](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52438149367): **SUCCESS** — ESLint, TypeScript, **163/163 unit tests PASS**, build y bundle budget PASS. Bundle total: **421.3 KiB gzip / 450 KiB**.
- CI Candidate [52438149323](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52438149323): **SUCCESS** — preflight Render QA PASS con Neon Preview aislado, 28 soportes públicos y `mza-trad-16` excluido; Playwright autenticado **14/14 PASS**.
- Visual QA [52438149488](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52438149488): **SUCCESS — 197 PASS / 3 SKIP**, 200 tests ejecutados. Comparación contra snapshots comprometidos PASS; no hubo regeneración ni modificación de snapshots.
- Artefactos de ejecución: E2E [run 52438149323](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52438149323) y Visual QA [run 52438149488](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52438149488).

### Alcance de la evidencia y límites
- La ejecución condicional omitió Render Preview smoke autenticado, Preview Deployment E2E, QA Deployment E2E y Vercel Preview E2E; no se declaran aprobados.
- Visual QA valida regresión automatizada contra los snapshots comprometidos de la rama; no equivale a aprobación manual de una baseline visual confiable.
- Continúan pendientes: QA visual manual autenticado, recorrido manual completo con teclado/lector de pantalla, inspección DevTools autenticada y revisión independiente formal.
- No se modificaron `main`, Neon Production, R2 Production ni datos productivos. PR #105 continúa Draft / NO-GO para merge hasta completar los controles manuales y la aprobación humana.


## Auditoría UX/UI integral e implementación transversal — 29/12/2026

**Código validado:** `49dee32061a12d7bc0e2c28b421ac258c124ccd2` · rama `uxui-evolution-candidate` · PR #105 (Draft).

### Cambios implementados
- Rutas no encontradas: se reemplazó la redirección silenciosa a Inicio por una página 404 contextual, integrada al layout público, con enlaces a Inicio e Inventario.
- Carga de rutas lazy: el fallback vacío se reemplazó por un estado visible y accesible con `role=status`, `aria-live` y `aria-busy`.
- Formularios: se normalizaron alturas mínimas de controles, tamaño de texto móvil de 16 px para evitar zoom automático y tratamiento visual de campos con `aria-invalid=true`.
- Navegación: Novedades quedó accesible desde navegación principal de escritorio y móvil.
- Media Kit: el resumen público y el formulario de contacto muestran tanto cantidad de soportes como cantidad de caras seleccionadas.
- Dashboard: la validación de sesión expone un estado de carga semántico para tecnologías asistivas.
- Regresiones: Playwright incorpora cobertura para rutas 404 y acceso a Novedades desde escritorio y móvil.
- Se conservaron las reglas de contraste, foco visible y movimiento reducido existentes; no se regeneraron snapshots.

### Validación automatizada del código
- CI [52440368907](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52440368907): **SUCCESS** — ESLint, TypeScript, unit tests, build y bundle budget PASS. Bundle total gzip: **420.91 KiB / 450 KiB**.
- CI Candidate [52440368955](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52440368955): **SUCCESS** — preflight Render QA con commit exacto, Neon Preview aislado, 28 soportes públicos, soporte archivado oculto y tarifas privadas; E2E autenticado **14/14 PASS**.
- Visual QA [52440368906](https://github.com/popnegro-org/grupo-comunicarte-refactoring/actions/runs/52440368906): pendiente al momento de registrar esta actualización; no se declara aprobado.
- Render QA: deployment `dep-dcpielnt1lnc73brqvn0` **LIVE** para el SHA exacto `49dee32061a12d7bc0e2c28b421ac258c124ccd2`.
- Vercel: no se pudo crear un Preview nuevo por límite de la API del plan (`402 payment_required: api-deployments-free-per-day`, retry 24 h). El último Preview Vercel disponible corresponde a un commit anterior y no se utiliza como evidencia del nuevo código.

### Alcance pendiente / seguridad
- QA visual manual de todas las rutas en escritorio y móvil; recorrido autenticado manual; lector de pantalla; inspección DevTools autenticada.
- El smoke autenticado de Render Preview, Preview Deployment E2E, QA Deployment E2E y Vercel Preview E2E fueron omitidos condicionalmente en CI Candidate; no se declaran aprobados.
- No se modificaron `main`, Neon Production, R2 Production ni datos productivos. PR #105 continúa Draft / NO-GO para merge hasta completar controles manuales y aprobación humana.
