# Administración de IMPRETAM

En Windows, instala Node.js 24 y abre **Administrar IMPRETAM.cmd** desde la carpeta del proyecto. El primer inicio instala las dependencias y necesita conexión. En otros sistemas usa `npm ci` una vez y después `npm run manager`. Conserva la terminal abierta. El acceso privado cambia en cada arranque. Evita compartir esa dirección o guardar una captura de la consola.

**Ver tienda** abre la tienda local que utiliza el panel. El lanzador puede iniciarla si hace falta. Con **Ctrl + K** puedes buscar cualquier sección. Las capturas se hicieron con una base de prueba sin clientes.

![Resumen de la administración del taller](panel-resumen.jpg)

## Preparar la primera venta

1. Abre **Precios y costos**. Busca `PLA-ROJO` e introduce el precio público y el costo unitario en pesos mexicanos. Si ofreces mayoreo, captura también su precio y el mínimo de unidades. Un precio público en blanco permite pedir cotización.
2. En **Inventario**, escribe las existencias por código y el mínimo para recibir avisos en el panel. Un campo vacío significa que no llevas conteo. Un cero muestra **Agotado** salvo en preventa. Puedes marcar un artículo como oculto para retirarlo del catálogo.
3. Usa **Guardar cambios** y revisa el resumen antes de confirmar. Abre **Ver tienda** o actualiza la pestaña que ya tenías abierta. Para corregir varias filas, pega columnas desde Excel o filtra, pulsa **Seleccionar resultados** y luego **Editar selección**. Comprueba el número de artículos afectados.
4. En **Pedidos** puedes registrar ventas del mostrador y de WhatsApp o revisar pedidos del sitio. Al registrar el pedido se apartan las existencias controladas. Revisa el pago antes de confirmarlo. Adjuntar un comprobante de hasta 5 MB en PDF, JPG o PNG no cambia su estado. Imprime la orden, registra la guía o marca la entrega según corresponda.
5. Tramita las cancelaciones y devoluciones en el pedido original para mantener el inventario y el historial de mayoreo. Las ventas del catálogo se confirman manualmente. Las cotizaciones de impresiones propias siguen su flujo independiente.

![Catálogo editable con precios y existencias por producto](panel-productos.jpg)

## Publicar productos y promociones

- **Productos y Categorías** permiten modificar las fichas, variantes, fotos y nombres de las categorías. El código identifica al producto en los pedidos. Conserva el mismo código al sustituir una fotografía o actualizar un precio.
- En **Diseños 3D**, usa **Importar archivos o ZIP**. Agrupa cada STL o 3MF y su foto con el mismo nombre base, por ejemplo `florero.stl` y `florero.png`. Revisa las coincidencias, duplicados y fotografías antes de guardar. La aplicación intenta crear miniaturas de los archivos sin foto. Si un modelo es muy complejo, añade la imagen manualmente.
- Confirma qué originales se pueden descargar gratis. En los diseños de pago, adjunta el original al producto y comprueba la descarga desde **Mis pedidos** tras confirmar el pago. Si quieres conservar versiones diferentes para clientes anteriores, usa un código distinto para cada versión.
- En **Promociones** crea el código, define su vigencia, condiciones y descuento, y elige si se anuncia en la tienda. Prueba el total con un carrito elegible. El servidor verifica el cupón de nuevo al registrar la venta.
- En **Personalizar sitio**, prepara la portada, el logotipo, los anuncios, el contacto, las categorías destacadas, el orden, las preguntas frecuentes y las condiciones de envío y devolución. Guarda el borrador y pulsa **Publicar** cuando esté listo. Puedes recuperar una versión anterior. Este flujo es independiente del guardado de inventario y precios.

## Clientes y equipo

- **Mi cuenta** permite registrarse con correo y contraseña, guardar direcciones y favoritos, consultar compras y cotizaciones y volver a pedir. Cada persona debe guardar sus proyectos en su cuenta para abrirlos desde otro equipo. Hay espacio para 24 documentos, hasta 8 MB por documento y 32 MB en total por cuenta.
- En **Mayoreo → Editar requisitos** puedes cambiar los valores iniciales de $3,000 MXN en 30 días o $36,000 en 365 días, con seis piezas participantes en el periodo elegido. Dirección revisa y aprueba cada cuenta. También puede establecer precios especiales y ajustar los tres paquetes en **Paquetes de reventa**. Consulta la [guía de mayoreo](mayoreo.md).
- **Marketing** permite gestionar suscripciones, exportar CSV, preparar campañas y revisar avisos de reposición. Los envíos requieren configuración y confirmación. **Estadísticas** resume ventas y actividad. Las ventas se agrupan por fecha de pago en Ciudad de México. Completa los costos antes de usar el informe de ganancia bruta.
- En el servidor compartido, **Equipo** asigna permisos de Dirección, Ventas, Almacén, Precios y costos o Marketing. **Actividad** muestra los cambios recientes. El acceso local directo es de Dirección. Cierra la consola cuando termines de usarlo.

## Respaldar y cambiar de computadora

La base incluye clientes, credenciales de acceso protegidas, pedidos, precios internos, fotos y archivos. **No la subas a GitHub**. GitHub guarda el código. Dos copias del repositorio con bases locales distintas funcionan de manera independiente.

1. En la computadora de origen usa **Configuración → Crear respaldo**. Espera a que aparezca la ruta de la copia verificada. Por defecto se crea en `IMPRETAM-respaldos` dentro de tu carpeta de usuario. El archivo SQLite contiene información privada. Guárdalo cifrado y restringe quién puede abrirlo.
2. Para trabajar en otro equipo con la misma información, transfiere esa copia por un medio privado. Detén tanto el panel como la tienda en el equipo de destino. Conserva primero su base anterior. Copia el respaldo como `.data/impretam.sqlite` en el proyecto de destino o usa la ruta que indique `IMPRETAM_DB`.
3. Abre el panel y revisa un pedido y un precio conocidos. El respaldo refleja el instante en que se creó. No combines ventas en dos bases paralelas.
4. Para trabajar simultáneamente desde varias computadoras, aloja un único servidor con almacenamiento persistente y acceso privado en `/panel`. Consulta [Operación y despliegue](../OPERACIONES.md). Allí se puede ejecutar `npm run backup` y copiar los respaldos fuera del servidor.

La publicación estática de GitHub Pages sirve las herramientas, las cotizaciones y los precios públicos de `precios.json`. Las cuentas, los pedidos sincronizados y la edición en vivo necesitan la tienda con servidor. Para publicar únicamente precios en la versión estática, consulta [Exportación de precios](precios.md).
