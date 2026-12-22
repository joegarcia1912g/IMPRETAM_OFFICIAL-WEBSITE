# Auditoría de las calculadoras y el revisor STL

Los importes de las pruebas son ejemplos en MXN. Las comparaciones se refieren a las funciones disponibles y las fórmulas publicadas por cada herramienta.

## Costos de impresión

[Prusa](https://blog.prusa3d.com/3d-printing-price-calculator_38905/) distingue el consumo de material, la preparación y las copias. IMPRETAM ahora permite sumar merma al material y repartir la preparación entre las piezas del pedido. También corrige el redondeo de medios centavos.

Con 100 g por pieza, 10 % de merma y $20 de preparación para cuatro piezas, el caso de prueba produce $69.02 por unidad y $276.08 en total. El tiempo y el peso se introducen por pieza. Si el laminador ya incluye purgas y soportes, evita contarlos dos veces.

## Ganancia por venta

[Shopify](https://www.shopify.com/ca/tools/profit-margin-calculator) calcula margen sobre ventas y distingue el recargo sobre costo. IMPRETAM incorpora además un precio por margen objetivo con comisión, empaque y gastos del pedido.

Con $90 de gastos por dos piezas, comisión del 10 % y margen objetivo del 20 %, el mínimo por pieza es $50 y el precio sugerido es $64.29. La calculadora avisa si la suma de comisión y margen llega al 100 %. El resultado se estima antes de impuestos.

## Velocidad de impresión

[PrusaSlicer](https://help.prusa3d.com/article/max-volumetric-speed_127176) calcula el límite de velocidad a partir del caudal máximo y una sección con extremos redondeados. IMPRETAM usa esa sección para una línea apoyada y conserva el cálculo rectangular como referencia.

Con 0.45 mm de ancho, 0.2 mm de capa y 12 mm³/s, los límites respectivos son 147.39 y 133.33 mm/s. Una capa mayor que el ancho genera una advertencia. Los puentes, la aceleración y los límites mecánicos requieren revisión en el laminador.

## Metros de filamento

[3D3D](https://3d3d.ca/tools/filament-calculator) relaciona peso neto, densidad, diámetro y longitud. IMPRETAM añade una reserva y calcula cuánto material falta para completar el pedido. Se corrigió el redondeo que podía contar una pieza adicional cerca del límite.

Al descontar 200 g de carrete y 20 g de reserva de un peso de 1,000 g, quedan 780 g. Alcanzan para 12 piezas de 65 g y faltan 65 g para la pieza 13. La precisión depende de la tara, el diámetro y la densidad reales.

## Revisor STL

[MeshMath](https://meshmath.com/stl-viewer/) muestra área y volumen y prueba el ajuste en dos orientaciones horizontales. IMPRETAM ahora informa el área, descuenta un margen por lado en X e Y y compara seis órdenes de ejes. Sugiere una orientación o una escala uniforme cuando hace falta.

Una pieza de 400 × 400 × 500 mm cabe al 50 % en un volumen de 220 × 220 × 250 mm con margen de 5 mm. El análisis usa una caja envolvente, asume milímetros y conserva el archivo original. El contacto y los voladizos se calculan en la orientación de entrada. No se prueban giros oblicuos.

## Verificación

Ejecuta `node web/tests/calculos.test.mjs` y `node web/tests/stl-check.test.mjs` desde la raíz. El primero comprueba fórmulas, redondeos, márgenes y ajustes de escala. El segundo analiza mallas binarias y ASCII, abiertas, invertidas y fuera de límites.
