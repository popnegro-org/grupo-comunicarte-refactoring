# Importación por carpetas de imágenes y videos

El panel **Gestión de soportes** incluye «Importar carpeta multimedia». El flujo está diseñado para el origen `folders` y la política `exceptions`: asigna automáticamente solo las rutas que contienen exactamente un `canonical_id` existente; cualquier ruta sin ID o con más de un ID exige selección manual del soporte antes de cargar.

## Estructura recomendada

Seleccionar la carpeta raíz `multimedia` (o una carpeta equivalente) con subcarpetas por ID:

```text
multimedia/
├── mendoza/
│   ├── mza-led-01/
│   │   ├── portada.webp
│   │   ├── galeria-01.webp
│   │   └── video-01.mp4
│   └── mza-trad-01/
│       └── portada.jpg
└── buenos-aires/
    └── bue-trad-01/
        └── portada.webp
```

El ID debe ser un segmento exacto de la ruta y existir en el inventario administrativo. No se infiere el soporte por el texto del nombre del archivo. Si la ruta contiene cero o más de un ID conocido, el operador debe asignar el soporte correcto desde la lista desplegable.

## Reglas y límites

- Formatos: JPG/JPEG, PNG, WebP, MP4, WebM y MOV.
- Límite por archivo: 10 MiB (igual que el endpoint de carga individual).
- Límite por lote: 100 archivos y 500 MiB.
- El MIME del navegador debe coincidir con la extensión admitida; el servidor vuelve a validar el contenido por firma binaria.
- Los archivos idénticos dentro del lote se bloquean por SHA-256 para revisión; no se suben automáticamente.
- Las cargas se procesan secuencialmente y muestran resultado por archivo. Si la sesión del panel permanece abierta, se pueden reintentar los fallidos sin volver a enviar los completados.
- El servidor guarda SHA-256 en metadata privada de `support_media` y devuelve el registro existente si el mismo contenido se vuelve a enviar al mismo soporte. Esto hace idempotente el reintento tras recargar la pantalla.
- Las claves R2 son nuevas e inmutables; el importador no sobrescribe ni elimina objetos existentes.
- Los recursos se registran mediante el endpoint administrativo existente, protegido por autenticación. No se habilitan uploads directos desde el navegador a R2.
- El primer recurso de un soporte sin multimedia queda como portada según el orden de carga del endpoint existente. Los siguientes se agregan como galería; no se reemplaza una portada existente ni se desactivan recursos previos.
- Un error parcial no revierte los archivos ya confirmados; se reintentan únicamente los pendientes/fallidos.

## Qué requiere revisión

1. Carpetas sin un ID canónico exacto.
2. Rutas que contienen más de un ID conocido.
3. Archivos con formato, MIME o tamaño no admitido.
4. Duplicados exactos dentro del lote.

Los archivos no válidos o duplicados deben quitarse del lote; no se pueden publicar cambiando su asignación. La revisión manual solo permite resolver la asociación del soporte, nunca omitir la validación del servidor.

## Alcance y seguridad

El importador no crea soportes, no cambia disponibilidad ni tarifas, no reemplaza medios y no modifica el esquema de Neon. Las cargas usan la configuración R2 del runtime al que está desplegada la rama. Para validación, usar exclusivamente Render QA y Neon Preview; no configurar ni ejecutar este flujo contra Production hasta completar el gate humano de release.

## Pruebas

La suite `tests/unit/media-folder-import.test.ts` cubre coincidencia exacta de ID, rutas ambiguas/desconocidas/inseguras y validación de MIME/extensión. La suite existente `tests/unit/mediaSignature.test.ts` cubre las firmas binarias aceptadas y los MIME incompatibles.
