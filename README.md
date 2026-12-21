# IMPRETAM · Taller 3D

[Ver la tienda](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/) · [Código de la interfaz](web/src) · [Servidor](server) · [Pruebas](web/tests)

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
| Portada y buscador | [catalog/storefront.js](web/src/catalog/storefront.js) |
| Filamentos, repuestos y categorías | [catalog/products.js](web/src/catalog/products.js) y [fotos](web/src/assets/store) |
| Tarjetas, filtros y vista ampliada | [catalog/storeCatalog.js](web/src/catalog/storeCatalog.js) |
| Diseños propios y sus dos opciones de compra | [catalog/creations.js](web/src/catalog/creations.js) |
| Sesión, cotización, carrito y pedidos | [shop/](web/src/shop) |
| Visor, NFC y archivos de proyecto | [editor/](web/src/editor) |
| Construcción de piezas, uniones y exportación | [geometry/](web/src/geometry), [flex/](web/src/flex), [export/](web/src/export) |
| Calculadoras, academia e impresión | [tools/](web/src/tools) |
| Tarifas y medición STL que usan el navegador y el servidor | [shared/](web/src/shared) |
| HTTP, archivos, pedidos, pagos y SQLite | [server/](server) |
| Estructura de las tablas | [drizzle/](drizzle) |

Cada pantalla mantiene su CSS junto al código. Los estilos base viven en [app/style.css](web/src/app/style.css). El HTML editable está en [web/index.html](web/index.html).

## Probar y publicar

| Comando | Resultado |
| --- | --- |
| `npm run dev` | Vite con recarga y API de pruebas en el mismo puerto |
| `npm run db:init` | Crea las tablas o aplica migraciones pendientes sin vaciar los registros |
| `npm run test:db` | Comprueba pedidos, archivos, cobros simulados y persistencia |
| `npm test` | Ejecuta también los casos de geometría, importación, NFC y exportación |
| `npm start` | Compila y sirve el taller con SQLite en el puerto 3000 |
| `npm run build` | Prepara la versión estática para GitHub Pages |

Trabaja en una rama por cambio. Ejecuta las pruebas y revisa la vista previa. Para publicar, ejecuta `npm run build`, incluye el código fuente y los cambios de `index.html` y `generated/` en el mismo commit y abre una solicitud de cambios hacia `main`. Pages sirve la raíz de esa rama. Los archivos de salida se regeneran automáticamente durante la compilación.

## Base de datos y límites de cada entorno

- **Codespaces y Node** guardan modelos, adjuntos STL, pedidos y tarifas en `.data/impretam.sqlite`. El archivo queda fuera de Git. Cada Codespace tiene su propia copia. Al eliminar el entorno se pierden los datos locales. Usa `IMPRETAM_DB` para indicar otra ruta de almacenamiento privado.
- **GitHub Pages** muestra el catálogo estático. La impresión, las herramientas de diseño y los pedidos continúan en Sites con su propia sesión. Los cambios de este repositorio no se sincronizan automáticamente con Sites.
- **Pruebas locales** usan una cookie de invitado de 30 días. Borrar la cookie desvincula esos pedidos del navegador. El modo local permite simular compras y carece de autenticación de administración y cobros reales. Mantén privado el servidor de pruebas.
- **Esquema**. La [plantilla SQLite](drizzle/impretam-inicial.sqlite) contiene tarifas iniciales y cero pedidos, clientes o modelos. El arranque usa los archivos SQL por orden y registra cada migración aplicada. Para ampliar el esquema agrega el siguiente archivo numerado sin alterar migraciones aplicadas.
- **Catálogo**. Los productos se mantienen en el módulo de catálogo. La base se usa para operaciones del taller. Las credenciales, archivos de clientes, bases de trabajo y STL de venta quedan fuera de Git.
