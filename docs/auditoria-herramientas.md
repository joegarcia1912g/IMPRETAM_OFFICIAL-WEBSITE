# IMPRETAM · Revisión de las 40 herramientas

El problema más difícil de detectar era que un modelo podía verse bien en pantalla y aun así no servir para la pieza real. El soporte de brocas, por ejemplo, entregaba un hueco de 15.9657 mm entre caras al pedir 16 mm. El cambio en la geometría recupera esos 16 mm en el archivo. Para elegir la holgura física falta imprimir una muestra.

## Dónde encontrar cada herramienta

| Herramientas | Revisión y resultados |
| --- | --- |
| 12 de texto | [Llavero de nombre, placa, letrero de escritorio, mascota, separador, posavasos, casita, hotel, medalla, estrella, flecha y horario](auditoria-texto.md) |
| 10 de formas y mecanismos | [Arcos, joyero, cables, brocas, aros, deslizador, clicker, teclado, jarrón y cubo infinito](auditoria-formas.md) |
| 5 de cálculo y revisión | [Costos, ganancia, velocidad, filamento y revisor STL](auditoria-calculos.md) |
| 13 de diseño y edición | [Imagen, QR, bloques, visor, Flexi y caja organizadora](#imagen-impresión-y-edición) y [cinco objetos de uso diario](#objetos-de-uso-diario) |

Las comparaciones se basan en funciones publicadas por sus desarrolladores. Las pruebas de fabricación digital se hicieron en IMPRETAM. No se compararon tiempos de procesamiento entre sitios.

## Imagen, impresión y edición

| Herramienta | Qué ofrece el referente | Qué se cambió y qué conviene comprobar |
| --- | --- | --- |
| Llavero desde imagen | [Image to 3D Lab](https://imageto3dlab.com/tools/3d-keychain-maker) permite revisar el recorte y los colores antes de descargar. | El editor distingue el tamaño del dibujo del total con la argolla. Avisa cuando un tono desaparece en el trazado o coincide con la base. |
| SVG a 3D | [Popto3D](https://popto3d.com/svg-to-stl) procesa trazos y rellenos vectoriales. | IMPRETAM muestra el detalle en mm y propone un tamaño mínimo cuando se perderían trazos. Todavía convierte el dibujo a una cuadrícula de hasta 192 px. En logos pequeños conviene revisar las letras y huecos. |
| Foto a contraluz | [ItsLitho](https://itslitho.com/guides/christmas-star-tree-topper-star-lithophane/) ajusta proporciones y espesores según la foto. | Se puede modificar el contraste del relieve sin cambiar las dimensiones. Una foto de 100 × 80 mm con marco de 3 mm por lado mide 106 × 86 mm en el archivo. Falta probar la luz con el filamento elegido. |
| Código QR | [DENSO WAVE](https://www.qrcode.com/en/howto/generate.html) relaciona la lectura con la resolución, el tamaño del módulo y el margen. | El código vacío ya no se reemplaza por otro texto. Hay una prueba plana para escanear con el celular, medidas de módulo y margen y avisos de contraste y detalle. Escanea también la pieza impresa. |
| Arte con bloques | [3MF Generator](https://3mfgenerator.com/guide/pixel-art) modifica la resolución, las dimensiones y el número de colores. | Se informa el ancho de cada bloque, cuántas celdas se pintaron y si solo queda la placa. La cuadrícula sigue siendo de 18 × 18. |
| Visor y editor 3D | [PrusaSlicer](https://help.prusa3d.com/article/move-rotate-scale-tools_1914?product=prusaslicer) admite rotación y escalado proporcional. | Se puede fijar el ancho, fondo o alto en mm. Con 61 mm de ancho, pedir 50 mm da 81.97 %. Si el archivo falla, el visor conserva el diseño anterior y avisa. Los colores de un archivo importado pueden simplificarse. |
| Flexi | [STL Buddy](https://stlbuddy.com/flexi-cutter) permite colocar uniones sobre el modelo. | Al recalcular se ocultan las medidas anteriores. Antes de descargar se indica el número de piezas y, si hay una holgura calculada, cuánto mide. Escalar después modifica el juego. Comprueba las bisagras en una pieza de prueba. |
| Caja organizadora | [Gridfinity Generator](https://gridfinitygenerator.com/en/bin) distingue paredes, divisiones y tamaño exterior. | La ficha indica el espacio interior de cada celda y su profundidad. Se verificó una caja de 100 × 80 × 30 mm con paredes de 2 mm y cuatro huecos de 47 × 37 × 28 mm. Las esquinas están redondeadas. |

## Objetos de uso diario

| Herramienta | Qué ofrece el referente | Qué se cambió y qué conviene comprobar |
| --- | --- | --- |
| Florero en espiral | [Vase Creator](https://vasecreator.com/) controla forma, medidas y pared. | La ficha añade la abertura entre las caras del borde y la profundidad descontando el fondo. El cuello puede ser más estrecho. |
| Maceta geométrica | [Vase Creator](https://vasecreator.com/) permite regular el desagüe. | Se conserva el modo automático y ahora se puede fijar la abertura útil entre caras o quitar el drenaje. Se probó un hueco de 18 mm en la maceta hexagonal de 50 mm. |
| Pantalla para lámpara | [Marmelow](https://marmelow.com/lamp-shade-generator/) distingue las dos aberturas y el tipo de montaje. | Se calculan las dos aberturas internas a partir de la malla. La pantalla no incluye un adaptador ni verifica el ensamble con un portalámparas. |
| Lapicero | [Mint](https://mint.gg/pen-holder-generator) ofrece distintos perfiles y compartimentos. | Se indican el diámetro interior de la boca y la profundidad útil. Se conserva una cavidad, sin divisores. |
| Cortador | [Formoteca](https://formoteca.com/generator/cookie-cutter/) separa el tamaño interior, la pared y el agarre. | El grosor del filo y el ancho del agarre se ajustan por separado. Las cuatro siluetas muestran las medidas de corte independientes del borde exterior. |

## Pruebas y siguientes pasos

1. Se recorrieron las 40 herramientas y los siete accesos adicionales a NFC en Chrome con ventanas de celular y escritorio. Se descargaron los 42 STL de esas rutas, contando los accesos NFC y usando un STL de ejemplo en el visor. Se compararon las dimensiones de los triángulos con la vista de impresión. Para los clickers se eligió **Para imprimir**, ya que la vista armada incorpora el interruptor.
2. En el navegador se probaron la recuperación ante archivos inválidos, cambios de medida y deshacer, la importación de SVG y el paso de una malla real desde el revisor al editor. En las cuatro calculadoras se comprobaron fórmulas y límites. En el editor, un ajuste válido se previsualiza mientras se escribe. Si no es válido se indica el ajuste o se bloquea la exportación.
3. Para repetir las pruebas automáticas ejecuta `npm test` en la raíz. Las pruebas nuevas cubren [medidas y contraste](../web/tests/design-review.test.mjs), [texto y montaje](../web/tests/text-layout.test.mjs), [encajes](../web/tests/geometry-fit.test.mjs) y [cálculos](../web/tests/calculos.test.mjs).

La siguiente verificación de taller sería imprimir una muestra de brocas, argollas, guías y bisagras con la boquilla y el material de venta. Después conviene escanear un QR impreso y revisar una litofanía a contraluz. Las pruebas digitales no demuestran tolerancia, resistencia, legibilidad física ni compatibilidad universal con laminadores.
