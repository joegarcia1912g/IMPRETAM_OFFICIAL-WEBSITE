# Carrito de catálogo

La tienda y el taller comparten el contador y la pantalla `#carrito`. El catálogo permite solicitar una cotización por WhatsApp. En la tienda con servidor, los artículos con precio se pueden pedir en línea con un cupón válido, recálculo del total y control de existencias. El taller verifica el pago en **Pedidos**. Las impresiones de modelos del usuario siguen su flujo independiente. Un pedido de impresión solo envía las líneas de modelos a `/api/orders`.

## Exportación

En **Productos del catálogo**, el botón **Descargar lista JSON** guarda `impretam-carrito.json`. La descarga funciona también en el sitio estático y no envía datos al servidor. Este ejemplo muestra una bobina, un repuesto y las dos modalidades de un llavero.

```json
{
  "version": 1,
  "type": "catalog-quote",
  "lines": [
    { "sku": "PLA-ROJO", "qty": 2 },
    { "sku": "FAH019", "qty": 1 },
    { "sku": "LLAVERO-LUMA-PIEZA", "qty": 5 },
    { "sku": "LLAVERO-LUMA-STL", "qty": 1 }
  ]
}
```

Cada línea contiene un identificador estable de producto o variante y una cantidad entera positiva. Las piezas físicas del mismo SKU se suman. Cada archivo STL aparece una sola vez. Las modalidades impresa y digital tienen códigos distintos. El archivo excluye datos de sesión, datos personales, precios, descuentos y totales.

## Integración

El ejemplo describe una solicitud de cotización. Al recibirla, valida la versión, el tipo, la lista de líneas y las cantidades. Busca cada SKU en el catálogo vigente. Comprueba los permisos del cliente en el servidor y recalcula el precio tras agrupar cantidades por SKU. Los artículos sin precio quedan pendientes de cotización y se excluyen del subtotal parcial. Confirma precios y entrega con el taller antes de iniciar cualquier cobro.

El navegador guarda la selección en `forma.carrito.catalogo` de `localStorage`, compartida en el mismo navegador y origen. Solo conserva SKU, cantidad, descripción pública y modalidad digital. Las impresiones se almacenan por separado. La tienda obtiene los importes unitarios con `priceFor(sku, qty)` y calcula subtotales en centavos.

Ejecuta `node web/tests/catalog-cart.test.mjs` desde la raíz para comprobar cantidades, mínimos por SKU y el formato de exportación.
