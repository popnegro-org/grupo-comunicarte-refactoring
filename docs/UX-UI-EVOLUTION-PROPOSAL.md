# Propuesta de evolución UX/UI — Grupo Comunicarte OOH

**Rama de trabajo:** `uxui-evolution-candidate`  
**Base auditada:** `pmv-validation-candidate` · `a85cfc32adfd4d978618efcb7c329d7e33ff48ff`  
**Alcance solicitado:** integral — sitio público, inventario, login, dashboard, gestión de soportes y Media Kits.  
**Dirección:** evolución de identidad y componentes; no reemplazo total ni cambio de reglas comerciales.

## 1. Criterio rector

La interfaz debe comunicar una empresa de medios OOH/DOOH y LED móvil: inventario físico y digital, ubicaciones, formatos, características técnicas y disponibilidad. La prioridad es que un anunciante encuentre y evalúe soportes y que el equipo interno pueda administrar inventario y solicitudes sin interpretar estados ambiguos.

Principios:
- Información verificable antes que frases promocionales.
- Nombres comerciales consistentes: **Publicidad exterior (OOH)**, **Pantallas digitales (DOOH)**, **LED móvil**.
- Mostrar datos técnicos únicamente cuando existan en el registro o en la fuente documental. No inferir audiencia, impactos, tráfico, alcance, resolución, dimensiones ni disponibilidad.
- Una acción primaria por contexto; acciones secundarias subordinadas.
- Reutilizar patrones y componentes; evitar modales y notificaciones redundantes.
- Responsive real: tabla operativa en escritorio y presentación adaptada a móvil.
- No alterar lógica, ownership, estados comerciales, pricing ni integraciones como parte del rediseño visual.

## 2. Auditoría del estado actual

### 2.1 Sitio público

| Área | Evidencia en código | Diagnóstico UX/UI | Prioridad |
|---|---|---|---|
| Inicio | `src/pages/Home.tsx` | Hero fotográfico y CTA visibles. El titular actual es amplio y no identifica de inmediato los tres formatos ni la cobertura. Hay secciones con copy aspiracional que puede sustituirse por información comercial concreta. | P1 |
| Soluciones | `src/pages/Soluciones.tsx` | Se distinguen tradicional, DOOH y LED móvil. La descripción de actualización en tiempo real y franjas horarias es una afirmación operativa que debe confirmarse antes de publicarse como capacidad garantizada. | P1 |
| Inventario | `src/pages/Inventario.tsx`, componentes `map/` e `inventory/` | Es el núcleo del producto: mapa, filtros, detalle, selección y Media Kit. Mantener el patrón mapa + ficha, mejorar la jerarquía de información y la lectura técnica de cada soporte. | P1 |
| Tarjetas y detalle | `SupportCard.tsx`, `LocationDetail.tsx`, `DetailTabs.tsx` | Hay información distribuida entre tarjeta, pestañas y panel. Normalizar el orden de datos y las etiquetas para comparar soportes con menos navegación. | P1 |
| Media Kit público | `MediaKits.tsx`, `MediakitPanel.tsx`, `Contacto.tsx` | El flujo conserva la selección y permite solicitar propuesta. Diferenciar claramente selección, solicitud recibida y propuesta emitida; no sugerir que seleccionar genera un documento o una cotización. | P1 |
| Contacto | `Contacto.tsx`, `Layout.tsx` | El teléfono comercial fue confirmado por el usuario como `+54 9 2617 50-0100` y actualizado en el enlace de WhatsApp de Contacto. El enlace del footer corresponde a SmartWeb (`Powered by SmartWeb`), no es un teléfono comercial de Grupo Comunicarte. | Resuelto |
| Navegación | `Navbar.tsx`, `Layout.tsx` | Estructura simple y responsive. Se puede mejorar la agrupación semántica de formatos y el acceso al inventario sin agregar más CTAs. | P2 |

### 2.2 Login y administración

| Área | Evidencia en código | Diagnóstico UX/UI | Prioridad |
|---|---|---|---|
| Login | `src/pages/auth/Login.tsx` | Mantener una pantalla enfocada en una única tarea, con errores de autenticación comprensibles y sin revelar detalles internos. Homogeneizar tokens con el panel. | P2 |
| Shell administrativo | `DashboardShell.tsx` | Sidebar, navegación móvil y encabezado ya están implementados. La navegación actual mezcla “Solicitudes Media Kits” y “Crear Media Kit”; conviene organizarla por tareas comerciales. | P1 |
| Dashboard | `Dashboard.tsx` | KPIs, distribución por plaza, tipologías y accesos rápidos. Revisar definiciones y denominadores: la interfaz presenta tasa de disponibilidad sobre inventario activo y tasa de ocupación, pero el modelo también contempla inactivos. Las etiquetas deben reflejar exactamente el cálculo real. | P1 |
| Inventario administrativo | `DashboardSupportList.tsx`, `SupportListView.tsx`, editor y preview | Es una tarea de gestión frecuente. Priorizar búsqueda, filtros, estado operativo, disponibilidad, plaza y acciones por fila. Separar claramente archivar, editar, reservar y previsualizar. | P1 |
| Solicitudes / Media Kit | `DashboardMediaKitWorkflow.tsx` | El archivo concentra carga, filtros, detalle, pricing, cotización, exportación y entrega. Es una superficie de alta complejidad: ordenar el flujo por etapas y separar visualmente datos del cliente, soportes, precios internos y entrega. La refactorización interna debe preservar el comportamiento existente. | P0 |
| Constructor de Media Kit | `DashboardMediaKitBuilder.tsx` | Requiere jerarquía secuencial: cliente, soportes, período, importe global aprobado y revisión/exportación. Mantener precios internos fuera de los materiales de cliente. | P1 |

### 2.3 Consistencia visual y contenido

- El sitio público usa una base neutra con verde institucional; el dashboard incorpora slate, azul y varios tonos de verde. Hay una oportunidad de unificar tipografía, escalas, radios, bordes, botones, badges, tablas y estados.
- El color no debe ser el único indicador de disponibilidad, estado operativo o avance comercial.
- La interfaz debe distinguir siempre **disponibilidad comercial** (Disponible/Reservado), **estado operativo** (Operativo/Mantenimiento/Inactivo) y **publicación** (Activo/Archivado). Son dimensiones distintas del contrato del PMV.
- Evitar textos genéricos como “premium”, “estratégico”, “de alto impacto” o “en tiempo real” si no se acompañan de un dato o una capacidad demostrable.
- Los nombres de formatos deben ser consistentes en navegación, filtros, tarjetas, ficha y Media Kit.

## 3. Dirección visual propuesta

### Identidad

- Evolucionar la identidad existente; no introducir una marca visual ajena.
- Base: azul institucional profundo para estructura y confianza B2B; verde de marca para acciones y estados positivos; verde de interacción **#009966** para foco y acciones principales.
- Neutros cálidos/fríos muy claros para superficies; texto de alto contraste; bordes discretos.
- Reducir gradientes, sombras decorativas, badges redundantes y contenedores anidados.
- Fotografía real de soportes y contextos urbanos. No usar imágenes genéricas como sustituto de datos del inventario.

### Sistema de componentes

- Tipografía: una familia sans-serif, escalas limitadas y jerarquía consistente.
- Botones: primario, secundario y terciario; misma altura y estados de foco/disabled.
- Estados: etiquetas textuales más icono; colores consistentes para Disponible, Reservado, Operativo, Mantenimiento, Inactivo, Pendiente, En proceso y Entregada.
- Formularios: etiquetas persistentes, ayudas junto al campo, errores en contexto y resumen de validación al guardar.
- Tablas: encabezado fijo cuando aporte valor, columnas esenciales, ordenamiento explícito y acciones agrupadas.
- Paneles y diálogos: usar panel lateral para detalle contextual y diálogo solo para confirmaciones de riesgo.
- Accesibilidad: foco visible, teclado, labels, nombres accesibles, contraste y respeto por `prefers-reduced-motion`.

## 4. Propuesta por experiencia

### Sitio público

**Inicio**
1. Hero: titular factual que indique publicidad exterior, formatos y cobertura.
2. Acciones: “Explorar inventario” (primaria) y “Solicitar propuesta” (secundaria).
3. Tres bloques de formato: Tradicional, Pantallas LED y LED móvil, con descripción técnica respaldada.
4. Plazas y acceso directo al inventario filtrado.
5. Soportes destacados solo si el flag y los datos del inventario lo respaldan.
6. Contacto comercial: WhatsApp `+54 9 2617 50-0100`.

Copy de referencia, sujeto a validación de cobertura:  
**“Publicidad exterior en Mendoza y Buenos Aires”**  
“Consultá soportes tradicionales, pantallas LED y LED móvil. Revisá ubicaciones y disponibilidad en el inventario.”

**Inventario**
- Mantener mapa como elemento central y filtros persistentes.
- En cada tarjeta priorizar: formato, nombre/ID, plaza, ubicación, disponibilidad y una imagen representativa.
- En la ficha, ordenar: ubicación, características técnicas disponibles, galería, estado y acción.
- No mostrar campos vacíos ni rellenarlos con estimaciones.
- En móvil, filtros accesibles sin ocultar el mapa ni perder el contexto del soporte seleccionado.

**Media Kit público**
- Mostrar selección, cantidad de soportes y datos básicos para revisión.
- Explicar en lenguaje directo que se envía una solicitud de propuesta; la selección no constituye reserva ni contratación.
- Confirmación posterior con identificador o referencia solo si el backend la devuelve.

### Administración

**Dashboard**
- Encabezado: “Resumen” + fecha de actualización real + acción “Actualizar”.
- KPIs: total de soportes activos, disponibles, reservados y solicitudes pendientes. Inactivos deben presentarse aparte o quedar explícitos en la definición del total.
- Distribución por plaza y tipología con cifras y enlaces al inventario filtrado.
- Bandeja de últimas solicitudes con estado, fecha, cliente y acción “Abrir”.
- Evitar gráficos decorativos sin decisión operativa asociada.

**Inventario**
- Vista principal tipo tabla en escritorio: soporte, plaza, formato, disponibilidad, estado operativo, publicación y última actualización (solo si existe).
- Búsqueda por ID, nombre y ubicación; filtros por plaza, formato y estados.
- Acciones por registro: Ver, Editar, Reservar/gestionar disponibilidad y Archivar, con confirmación contextual para operaciones de riesgo.
- En móvil, tarjetas compactas con los mismos campos y acciones.

**Solicitudes y Media Kits**
Organizar el trabajo en una secuencia visible:
1. Solicitud recibida.
2. Revisión de cliente y soportes.
3. Cotización: período, aprobación del importe global y revisión de líneas.
4. Generación y control de PDF/PPTX.
5. Preparación de entrega y confirmación manual del envío.

Cada etapa debe indicar qué falta para avanzar, qué se guardó y cuál es la siguiente acción. Mantener los estados del backend y no etiquetar un Media Kit como entregado hasta registrar la entrega. Las solicitudes con ownership pendiente deben mostrar el bloqueo y su motivo sin ofrecer acciones que no puedan completarse.

**Constructor**
- Presentar un resumen persistente de cliente y soportes seleccionados.
- Agrupar campos en secciones breves; validar período y monto antes de permitir “Guardar” o “Preparar archivos”.
- Separar visualmente los precios internos de la propuesta global para cliente.
- Mostrar estado de PDF y PPTX por separado; no asumir que un archivo fue enviado porque fue generado o descargado.

## 5. Reglas de UX Writing

1. Cada texto debe informar qué es, qué dato muestra o qué acción ocurrirá.
2. Evitar adjetivos promocionales sin evidencia: “premium”, “líder”, “máximo alcance”, “alto impacto”, “estratégico”.
3. Preferir verbos concretos: Ver, Filtrar, Seleccionar, Guardar, Editar, Preparar archivos, Registrar entrega.
4. No usar “reservado” como sinónimo de inactivo o no publicado.
5. No usar “cotización”, “reserva”, “entrega” o “enviado” hasta que el evento correspondiente esté persistido.
6. Mantener el voseo en la experiencia pública y un tono operativo directo en administración.
7. Mostrar unidades y fechas completas cuando sean relevantes; no inferir métricas de audiencia.

## 6. Orden de implementación propuesto

| Etapa | Alcance | Criterio de salida |
|---|---|---|
| 0 — Integridad | Teléfono comercial confirmado y actualizado; validar afirmaciones de capacidades DOOH/LED móvil; definir denominadores de KPIs. | Contenido y métricas sin contradicciones. |
| 1 — Sistema visual | Tokens, tipografía, botones, campos, badges, tablas, paneles y responsive. | Componentes compartidos consistentes sin regresión funcional. |
| 2 — Administración | Shell, Dashboard, Inventario, Login. | Tareas frecuentes localizables y completables en desktop/móvil. |
| 3 — Media Kit | Solicitudes, constructor, estados, exportación y entrega. | Flujo secuencial; estados y bloqueos comprensibles; pricing confidencial. |
| 4 — Sitio público | Inicio, Soluciones, Soportes, Inventario, Media Kit, Contacto y footer. | Mensaje OOH/DOOH/LED móvil preciso y recorrido comercial consistente. |
| 5 — QA | Playwright, accesibilidad, responsive, regresión visual y revisión de copy. | Lint, typecheck, tests, build y QA visual/funcional PASS. |

## 7. Matriz de QA de la iteración

- Viewports: 320, 360, 390, 414, 768, 1024, 1280 y 1440 px.
- Rutas públicas: `/`, `/soportes`, `/soluciones`, `/nosotros`, `/inventario`, `/mediakits`, `/contacto`.
- Rutas administrativas: `/login`, `/dashboard`, `/dashboard/soportes`, alta/edición/preview/reserva de soporte, `/dashboard/solicitudes`, `/dashboard/mediakits/nuevo`.
- Flujos: búsqueda y filtros, selección y retiro, solicitud, autenticación, edición, reserva, cotización, exportación PDF/PPTX y registro de entrega.
- Accesibilidad: teclado, foco, lector de pantalla básico, labels, contraste, mensajes de error y movimiento reducido.
- Integridad: disponibilidad, estado operativo y publicación separados; ownership pendiente bloqueado; precios internos no visibles al público ni exportados.
- Ejecutar lint, typecheck, unit tests, build, Playwright y revisión de consola. La comparación visual debe usar una baseline aprobada, no bootstrap automático.

## 8. Límites y decisiones pendientes

- La auditoría de esta iteración es de código y documentación del commit indicado. No se declara una inspección visual manual autenticada de cada pantalla en el despliegue actual.
- El QA previo del candidato registró 150 pruebas visuales aprobadas y 2 skips esperados; eso no reemplaza la validación visual del nuevo diseño.
- **Resuelto:** teléfono comercial confirmado `+54 9 2617 50-0100`; enlace actualizado en `Contacto.tsx`. El footer conserva el enlace de atribución de SmartWeb.
- Confirmar si las pantallas LED admiten actualización en tiempo real y segmentación horaria como se afirma actualmente.
- Confirmar qué campos técnicos y métricas comerciales están autorizados para publicación.
- Esta propuesta no modifica datos Neon, credenciales, secretos, Production, DNS ni el PR #90. La implementación visual se realizará en esta rama candidata y se validará antes de solicitar revisión independiente.
