# Precios y boletín de IMPRETAM

## Actualizar el catálogo

Abre **Administrar IMPRETAM.cmd**. En **Precios y costos** puedes editar celdas, pegar columnas de una hoja de cálculo y aplicar cambios en lote. Revisa la [guía del panel](panel-admin.md). Los cambios guardados se reflejan en la tienda conectada al mismo servidor al actualizar la página.

## Calculadora de margen y exportación para GitHub Pages

En el panel local, entra en **Configuración → Herramientas de precios y exportación anterior**. La utilidad de compatibilidad mantiene estas opciones.

1. En **Precios**, busca un nombre o código. Para poner la misma tarifa a varios productos, filtra por categoría o nombre y abre **Aplicar precios en grupo**. Comprueba cuántos resultados abarca el filtro.
2. Para importar una tabla, abre **Pegar de Excel o importar CSV**. Puedes descargar el CSV del filtro, editarlo y volver a cargarlo. También puedes pegar cuatro columnas de una hoja de cálculo y elegir **Leer filas**. Copia únicamente las filas que deseas cambiar. Al importar, una celda vacía borra el valor de esa columna.
3. Revisa el filtro **Con cambios**, pulsa **Guardar en este equipo** y recarga la [tienda local](http://127.0.0.1:5173/#tienda). Para iniciar la tienda usa **Abrir IMPRETAM.cmd**.

Ejemplo ficticio con importes por pieza en pesos mexicanos.

| Código | Público | Mayoreo | Mínimo |
| --- | ---: | ---: | ---: |
| PLA-ROJO | 300 | 260 | 4 |

En el ejemplo, un cliente aprobado paga $260 por pieza cuando pide al menos cuatro bobinas de ese código. Con tres paga $300 por pieza. El mínimo del pedido se calcula por código. El [historial para ingresar a mayoreo](mayoreo.md) puede incluir varios códigos.

Si solo vendes al público, llena únicamente el precio público. Para dejar un producto por cotizar, vacía sus tres campos. Los STL admiten una unidad y quedan fuera del historial de compras que da acceso al programa.

## Elegir un precio con margen

Abre **¿Qué precio de mayoreo me conviene?**. Suma el costo de compra o fabricación, merma, tiempo, empaque y demás gastos por pieza. Trabaja con la misma base de impuestos en todos los importes. La calculadora divide el costo unitario entre uno menos el margen deseado sobre la venta. Redondea hacia arriba al centavo.

Si una pieza cuesta $200 y buscas conservar 20 % de margen, el precio mínimo es $250. Con un precio público de $300 podrías descontar hasta $50. Si eliges cobrar $260 te quedan $60 por pieza después de los costos incluidos. El cálculo no guarda tarifas.

## Publicar sin exponer el mayoreo

En **Publicar precios** descarga `precios.json`, abre **Subir a GitHub** y reemplaza solo ese archivo en la raíz de `main`. Revisa los cambios y confirma el commit. Tras la publicación, comprueba la [tienda pública](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#tienda). Para actualizar solo ese archivo no hace falta volver a compilar la interfaz.

El CSV interno incluye tarifas privadas. Conserva en privado ese archivo, el listado de correos y la base `.data/impretam.sqlite`. GitHub respalda el código y los precios públicos. Para trasladar los datos del taller, detén el panel y la tienda antes de hacer una copia privada de la base. Si usas `IMPRETAM_DB`, ambos procesos deben apuntar a la misma base.

## Boletín y conexión de la tienda

En la tienda con servidor, el cliente escribe su correo y acepta recibir novedades. En **Marketing** puedes exportar el CSV, dar de baja una dirección y preparar campañas. El envío requiere un remitente configurado y una confirmación explícita.

En GitHub Pages, el visitante debe enviar por WhatsApp la solicitud de alta o de revisión de mayoreo. Esas solicitudes no se incorporan solas a la base. Para automatizar las altas y mostrar tarifas personalizadas en internet se necesita desplegar el servidor con almacenamiento persistente y cuentas verificadas. La integración del cobro se describe en [Carrito de catálogo](carrito.md).
