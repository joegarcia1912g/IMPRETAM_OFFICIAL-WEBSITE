# Personalización de texto y montaje

Se probaron los 12 generadores de texto. Antes, borrar el estado de una placa, el nombre del hotel o la segunda línea de un horario impedía construir la pieza. Ahora esos campos son opcionales y el texto principal ocupa el espacio disponible.

## Comparación funcional

- [BnB3D](https://bnb3d.eu/en/licence-plate-keychain-generator) separa la matrícula del texto de la placa. IMPRETAM permite dejar vacío el estado y aprovecha la altura disponible para la matrícula.
- [Polar Cloud](https://polar3d.com/tools/sign-generator) ofrece plantillas de identificación para mascotas, equipaje y puertas. En IMPRETAM el identificador de habitación conserva su número al quitar el nombre del hotel y la placa de mascota permite variar el diámetro de la argolla.
- [SimplerCAD](https://simplercad.com/generators/custom-keychain-studio.html) permite ajustar el diámetro y la posición de la argolla. IMPRETAM añade diámetros para mascotas, estrellas y separadores. El llavero de nombre conserva la selección de lado.
- [Depthue](https://depthue.com/studio/sign-generator/) ofrece hasta tres líneas y dos o cuatro orificios. Los rótulos de IMPRETAM admiten dos orificios o una superficie sin perforar. La flecha conserva una línea para el destino.
- [Lok3D](https://www.lok3d.com/create/medal?lang=en) dispone el texto de la medalla en arcos. Aquí se añadió un segundo renglón recto para el puesto o la fecha. Su [separador](https://www.lok3d.com/create/bookmark?lang=en) permite elegir si lleva orificio. El nuestro conserva la perforación y permite variar el diámetro.
- [The3DAI](https://the3dai.com/coaster-generator) admite varias formas y dos líneas. El posavasos de IMPRETAM mantiene la base circular y permite dos líneas grabadas.

## Resultados por herramienta

| Generador | Mejora comprobada | Límite de diseño |
| --- | --- | --- |
| Nombre | El nombre «Alejandra» cabe en 60 mm de ancho máximo. | El borde, el símbolo y la argolla aumentan el ancho de la pieza. |
| Letrero | La «Í» respeta 30 mm de altura máxima. | El pie sobresale del contorno del texto. |
| Placa | Acepta un estado vacío y conserva las dimensiones exteriores. | La matrícula sigue siendo obligatoria. |
| Mascota | Cambiar el orificio de 4 a 5 mm retira el volumen previsto. | El diámetro se limita a 3–5 mm para mantener pared alrededor del aro. |
| Separador | Admite dedicatoria y perforación de 3–6 mm. | El texto comparte espacio con la luna y las estrellas. |
| Posavasos | La segunda línea se graba sin aumentar el grosor. | Es circular y la profundidad máxima es 1.8 mm. |
| Casita | Cabe una segunda línea bajo el nombre o número. | Admite hasta 14 caracteres adicionales. |
| Hotel | Sin nombre de hotel se centra el número de habitación. | La habitación admite hasta 5 caracteres. |
| Medalla | Una fecha o puesto sustituye el adorno inferior. | Hasta 12 caracteres en línea recta. |
| Estrella | El orificio de 3–6 mm conserva el perfil exterior. | La posición se mantiene en la punta superior. |
| Flecha | El destino conserva su orientación al invertir la flecha. Se puede eliminar la fijación. | Dos perforaciones iguales de 4, 5 o 6 mm o ninguna. |
| Horario | Sin línea secundaria se centra el título. El montaje es opcional. | Hasta 28 caracteres en la línea de horas. |

## Pruebas

Desde la raíz, `node web/tests/text-layout.test.mjs` comprueba 68 STL con medidas normales y extremas, acentos, líneas opcionales y cambios de orificio. El volumen retirado al pasar de 4 a 5 mm coincide con el de los cilindros teóricos con menos de 0.5 % de desviación. También pasaron las pruebas de tipografía, placas, nombres y letreros.

Los resultados validan geometría digital. La lectura de trazos finos y el ajuste de argollas y tornillos requieren una muestra impresa con el material y la boquilla de producción.
