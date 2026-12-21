# IMPRETAM_OFFICIAL WEBSITE

[Ver la página publicada](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/)

## Editar en Codespaces

Abre una terminal en la raíz del repositorio. Usa Node.js 22 o superior.

```sh
npm ci
npm run dev
```

Abre el puerto 5173 desde la pestaña Ports. Al guardar un cambio verás el resultado en la vista previa. Usa Ctrl+C para detener el servidor.

| Para cambiar | Edita |
| --- | --- |
| Portada y categorías | web/src/storefront.js y storefront.css |
| Productos, fotos y filtros | web/src/storeCatalog.js, storeCatalog.css y assets/store/ |
| Llaveros y opciones de compra | web/src/creations.js y assets/creations/ |
| Navegación y título | web/src/main.js y web/index.html |
| Impresión de modelos | web/src/printPage.js |
| Herramientas 3D | web/src/editor.js y web/src/flex/ |

Las rutas abreviadas de la tabla son relativas a web/src/. El index.html de la raíz contiene la versión compilada que publica GitHub Pages. Se regenera con cada compilación.

## Probar y publicar

Revisa tus cambios antes de enviarlos a main.

```sh
npm test
npm run build
git status
git add web/src web/index.html index.html
git commit -m "Actualizar la tienda de IMPRETAM"
git push origin main
```

Si modificaste otros archivos, agrégalos también al commit. GitHub Pages sirve la raíz de main. Ejecuta npm run build antes de publicar para incluir los cambios.

## Alcance

Este repositorio contiene la interfaz del proyecto de Sites adaptada a GitHub Pages. En desarrollo puedes editar las herramientas 3D localmente. En producción se abren en el taller de Sites para conservar los proyectos y la sesión de compra. El carrito, los archivos y los pedidos necesitan el servicio original. La base de datos, los pagos del servidor y los archivos STL de venta quedan fuera del repositorio público.

Los cambios en GitHub y Sites se mantienen por separado.
