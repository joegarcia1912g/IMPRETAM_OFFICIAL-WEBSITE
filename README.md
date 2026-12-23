# IMPRETAM · Taller 3D

[Ver las herramientas](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/) · [Código de la interfaz](web/src) · [Servidor](server) · [Pruebas](web/tests)

## ImpreTam Studio

Prueba [Kit Card](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#crear/kitcard) para convertir un modelo 3D en una tarjeta de piezas encajables. Hay una [guía del editor](docs/kit-card.md) y un [tiburón de ejemplo con probeta de ajuste](examples/kit-card).

También puedes consultar cómo [crear un relieve con SVG](docs/svg-precision.md), [revisar y reparar un STL por capas](docs/revision-stl.md) o [continuar un proyecto en otro equipo](docs/guardado.md).

Consulta la [auditoría de las 40 herramientas](docs/auditoria-herramientas.md) para ver las mejoras, las comparaciones con otros editores y las pruebas que siguen pendientes en impresora.

Consulta la [arquitectura y guía de motores](docs/engines/README.md), el [registro de licencias](THIRD_PARTY_NOTICES.txt), los [resultados y limitaciones](docs/engines/performance.md) y los [ejemplos STL y 3MF](examples/studio/README.md).

## Abrir en Windows

Con Node.js 24 instalado, haz doble clic en **Abrir IMPRETAM.cmd**. La primera vez necesita Internet para instalar las dependencias. Si el servidor aún no está activo, deja abierta la ventana que lo inicia. Abre [el inicio local](http://127.0.0.1:5173/#inicio) en esa misma computadora. En otra computadora usa el enlace público de arriba o inicia allí una copia del proyecto.

## Administrar la tienda

Abre **Administrar IMPRETAM.cmd** y consulta la [guía ilustrada del panel](docs/panel-admin.md). Puedes actualizar existencias, [pegar precios desde Excel](docs/precios.md), importar diseños e imágenes por lote, publicar promociones y gestionar pedidos, clientes y [mayoreo](docs/mayoreo.md). La tienda con servidor comparte los cambios del panel. El [carrito de catálogo](docs/carrito.md) también permite exportar una lista para integrarla con otro sistema.

## Empezar en Codespaces

Usa Node.js 24 y ejecuta estos comandos en la raíz del proyecto.

```sh
npm ci
npm run dev
```

En **Ports** abre el puerto **5173** como privado. Los cambios en la interfaz aparecen al guardar. Usa datos ficticios. La base local se crea al arrancar.

## Dónde cambiar cada cosa

| Necesito modificar | Empiezo en |
| --- | --- |
| Cabecera, menú, tema y navegación | [app/navigation.js](web/src/app/navigation.js) |
| Qué vista abre cada dirección | [main.js](web/src/main.js) |
| Portada de herramientas y categorías | [tools/catalog.js](web/src/tools/catalog.js) y [tools/directory.css](web/src/tools/directory.css) |
| Revisor STL | [stl-check.js](web/src/tools/stl-check.js) y [stl-analysis.js](web/src/tools/stl-analysis.js) |
| Buscador global y pie de página | [catalog/storefront.js](web/src/catalog/storefront.js) |
| Filamentos, repuestos y categorías | [catalog/products.js](web/src/catalog/products.js) y [fotos](web/src/assets/store) |
| Tarjetas, filtros y vista ampliada | [catalog/store-catalog.js](web/src/catalog/store-catalog.js) |
| Diseños propios y sus dos opciones de compra | [catalog/creations.js](web/src/catalog/creations.js) |
| Sesión, cotización, carrito y pedidos | [shop/](web/src/shop) |
| Visor, NFC y archivos de proyecto | [editor/](web/src/editor) |
| Construcción de piezas, uniones y exportación | [geometry/](web/src/geometry), [flex/](web/src/flex), [export/](web/src/export) |
| Calculadoras, academia e impresión | [tools/](web/src/tools) |
| Tarifas y medición STL que usan el navegador y el servidor | [shared/](web/src/shared) |
| HTTP, archivos, pedidos, pagos y SQLite | [server/](server) |
| Estructura de las tablas | [drizzle/](drizzle) |

Cada pantalla mantiene su CSS junto al código. Los estilos base viven en [app/style.css](web/src/app/style.css). El HTML editable está en [web/index.html](web/index.html).

## Diseño y revisión

La ruta inicial muestra todas las herramientas. Las categorías se pueden enlazar con `#apps/llaveros`, `#apps/fidgets`, `#apps/clickers`, `#apps/hogar`, `#apps/organiza`, `#apps/negocio` y `#apps/nombres`. El catálogo comercial sigue en `#tienda`.

El [visor y el revisor](docs/revision-stl.md) admiten archivos STL binarios de hasta 160 MB y 3 millones de triángulos. El [selector de modelos](docs/abrir-modelos.md) abre archivos locales, piezas de un 3MF o ZIP. Para STL ASCII y cotización se conservan los límites de 32 MB y 600 000 triángulos. Ajusta el volumen útil de tu impresora y confirma paredes, holguras, puentes y soportes en el laminador. Los clickers necesitan interruptores MX de placa por separado. Antes de imprimir un lote, valida el encaje y las piezas móviles en la impresora de destino.

## Probar y publicar

| Comando | Resultado |
| --- | --- |
| `npm run dev` | Vite con recarga y API de pruebas en el mismo puerto |
| `npm run db:init` | Crea las tablas o aplica migraciones pendientes sin vaciar los registros |
| `npm run backup` | Genera una copia privada y verificada de la base configurada |
| `npm run test:db` | Comprueba pedidos, archivos, cobros simulados y persistencia |
| `npm test` | Ejecuta también los casos de geometría, importación, NFC y exportación |
| `npm start` | Compila y sirve el taller con SQLite en el puerto 3000 |
| `npm run build` | Prepara la versión estática para GitHub Pages |

Trabaja en una rama por cambio. Ejecuta las pruebas y revisa la vista previa. Para publicar, ejecuta `npm run build`, incluye el código fuente y los cambios de `index.html` y `generated/` en el mismo commit y abre una solicitud de cambios hacia `main`. Pages sirve la raíz de esa rama. Los archivos de salida se regeneran automáticamente durante la compilación.

## Base de datos y límites de cada entorno

- **Codespaces y Node** guardan modelos, adjuntos STL, pedidos y tarifas en `.data/impretam.sqlite`. El archivo queda fuera de Git. Cada Codespace tiene su propia copia. Al eliminar el entorno se pierden los datos locales. Usa `IMPRETAM_DB` para indicar otra ruta de almacenamiento privado.
- **GitHub Pages** permite diseñar y preparar una cotización sin iniciar sesión. El navegador conserva la selección del catálogo y consulta los precios públicos en `precios.json`. Los productos sin precio quedan por cotizar. Las solicitudes de mayoreo y boletín se envían manualmente por WhatsApp. Para cotizar un modelo propio descarga el STL o el 3MF y adjúntalo. Los cambios de este repositorio no se sincronizan automáticamente con Sites.
- **Tienda con servidor**. Permite registro, historial y gestión de pedidos. El visitante invitado depende de la cookie del navegador. Los pagos del catálogo se confirman manualmente. El panel privado se puede abrir con el lanzador o en `/panel` tras [configurar el acceso del equipo](OPERACIONES.md). Mantén privado el servidor de pruebas.
- **Esquema**. La [plantilla SQLite](drizzle/impretam-inicial.sqlite) contiene tarifas iniciales y cero pedidos, clientes o modelos. El arranque usa los archivos SQL por orden y registra cada migración aplicada. Para ampliar el esquema agrega el siguiente archivo numerado sin alterar migraciones aplicadas.
- **Catálogo**. Los productos se mantienen en el módulo de catálogo. La base se usa para operaciones del taller. Las credenciales, archivos de clientes, bases de trabajo y STL de venta quedan fuera de Git.

## Administración y calidad

Consulta la [guía de operaciones](OPERACIONES.md) para configurar Cloudflare Access, permisos, caché y controles de calidad.
