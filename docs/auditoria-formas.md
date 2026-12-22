# Revisión de 10 generadores de IMPRETAM

Las diez herramientas produjeron mallas cerradas en la configuración inicial y en los extremos de sus controles. Las mejoras principales son el ajuste de los huecos, la precisión de las guías móviles y el tiempo de respuesta del cubo al editar un grabado.

## Ajuste de las piezas

Una circunferencia exportada tiene lados rectos. Antes se medía el diámetro entre vértices y un cilindro podía topar con las caras. Ahora las caras del hueco son tangentes al círculo solicitado. El cambio corrige la malla digital. La holgura que requiera cada impresora se elige aparte.

| Abertura medida en la malla | Antes | Ahora | Objetivo |
| --- | ---: | ---: | ---: |
| Alojamiento de broca | 15.9657 mm | 16.0000 mm | 16 mm |
| Orificio de la argolla | 7.9753 mm | 8.0000 mm | 8 mm |
| Ranura para cable de 10 mm con 1.2 mm de juego total | 11.1865 mm | 11.2000 mm | 11.2 mm |

Las mediciones se redondean a cuatro decimales. La [prueba de ajuste](../web/tests/geometry-fit.test.mjs) comprueba la distancia a las caras con una tolerancia numérica de 0.00002 mm. No equivale a la precisión física de impresión.

## Hogar y organización

| Herramienta y referente | Resultado en IMPRETAM | Límite |
| --- | --- | --- |
| Arcos decorativos (`arcoiris`). El [arcoíris de DakotaWLacy](https://www.printables.com/model/834855-stackable-rainbow-open-ended-play) se compone de nueve arcos independientes. | Se generan de 2 a 6. Los controles identifican qué arcos comparten un color. Se verificaron seis cuerpos con bandas de 6 mm y separación de 0.6 mm. | Tres tonos se repiten de dentro hacia fuera. Falta medir la estabilidad en posición vertical. |
| Joyero floral (`joyero`). [Mint](https://mint.gg/ring-holder-generator) permite variar la silueta y el número de conos. | Un solo cuerpo con 5 a 18 pétalos. El control de altura ahora indica que mide desde la base hasta la punta. Se probó la bandeja de 70 mm con 18 pétalos y 95 mm de altura. | Un cono central. El diámetro nominal describe la circunferencia que contiene los pétalos. La anchura por eje puede ser menor. |
| Organizador de cables (`cables`). [ScadPack](https://scadpack.app/designs/cable-comb/) ofrece ranuras abiertas y separación ajustable. | Se corrigió el asiento semicircular de los 2 a 12 canales y se puede introducir el diámetro del cable en pasos de 0.1 mm. El juego se suma una sola vez al diámetro. | Todos los canales tienen la misma sección. La entrada abierta permite retirar el cable. |
| Soporte de brocas (`brocas`). [Merkez Atölye](https://3d.merkezatolye.com/en/part/tool-holder/) regula el diámetro y la profundidad. | Las aberturas útiles de 4 a 16 mm admiten pasos de 0.05 mm, incluido 6.35 mm. Se verificaron los 40 arreglos de filas y columnas con seis diámetros por arreglo. Los 240 STL pasaron. | Un diámetro por soporte. La profundidad depende de la altura menos 2.4 mm de fondo. Introduce la medida final con el juego deseado. |

## Mecanismos

| Herramienta y referente | Resultado en IMPRETAM | Límite |
| --- | --- | --- |
| Aros giratorios (`orbita`). [Lunar Prototypes](https://lunarprototypes.com/catalog/toys/ring-fidget-toy.html) presenta cuatro aros con ajuste de holgura. | De 3 a 5 aros. La superficie interior conserva la holgura radial al girar el polígono vecino. Se verificaron holguras de 0.30, 0.45 y 0.70 mm, rotación y retención axial. | La altura es de 7.2 mm. El diámetro nominal incluye las crestas del borde ondulado. |
| Deslizador (`riel`). [Slider Clicker](https://cults3d.com/en/3d-model/game/slider-clicker-print-in-place) propone un recorrido con puntos de retención. | La guía de IMPRETAM ofrece desplazamiento continuo con extremos semicirculares corregidos. Se probó el recorrido hasta ambos topes y la retención vertical. | El recorrido entre centros es el largo menos el ancho. No incluye posiciones de clic. |
| Llavero clicker (`clicker`). [Create.Blitch](https://createblitch.com/make/switch-keychain) usa interruptores compatibles con MX y teclas impresas. | Se corrigió el orificio para la argolla y se admiten medidas de 4 a 8 mm en pasos de 0.5 mm. Las pruebas comprobaron el asiento y la cruz del vástago. | Requiere un interruptor físico y una argolla. Se recomienda probar el ajuste con el modelo de interruptor elegido. |
| Mini teclado (`teclado`). El [probador de Mint](https://mint.gg/3d-switch-tester-generator) usa centros de 19.05 mm y una placa de 1.6 mm. | IMPRETAM usa el mismo paso entre centros con una pestaña de 1.5 mm. Se verificaron de 2 a 5 teclas, ambas formas, las vistas de ensamble y la exportación plana. | Una fila mecánica. Los interruptores ilustrados se excluyen del archivo. Sin electrónica. |
| Cubo infinito (`infinito`). [LyraMaker](https://lyramaker.com/products/infinity-cube/) ajusta el tamaño y la separación de las bisagras. | Se verificaron ocho bloques y ocho bisagras. Se reutiliza la geometría al cambiar mayúsculas, espacios finales o el patrón cuando ya hay ocho letras. Un espacio interior sigue permitiendo grabar un símbolo. | Grabado de hasta ocho caracteres. Se comprobó el espacio entre cuerpos y queda pendiente probar el plegado físico. |

## Jarrón

El generador de [LayerForge](https://getlayerforge.com/generators/vase) ofrece seis perfiles y ajustes de dimensiones. El jarrón de IMPRETAM (`anfora`) combina un perfil con seis acabados, entre 90 y 215 mm de altura. Ahora los controles distinguen el diámetro exterior del cuello y el de la boca. Con una boca de 48 mm y pared radial de 2 mm, la dimensión nominal interior es de 44 mm.

Los cortes digitales confirmaron el fondo continuo, la cavidad superior y los seis acabados diferenciados. Se comprobó también el efecto de la superficie compartida en `florero`. El espesor radial no garantiza un espesor perpendicular uniforme en relieves inclinados. La estanqueidad física sigue sin comprobarse.

## Cómo repetir las pruebas

Ejecuta desde la raíz del proyecto, con las dependencias instaladas.

```sh
node web/tests/home.test.mjs
node web/tests/toys.test.mjs
node web/tests/parametric.test.mjs
node web/tests/geometry-fit.test.mjs
```

Las pruebas cubren exportación STL y 3MF, colisiones de los mecanismos, cortes de recipientes, medidas útiles y algunos límites combinados. El barrido adicional de 240 STL del soporte usó de 2 a 9 columnas y de 1 a 5 filas, con diámetros de 4, 4.05, 6.35, 7, 11.65 y 16 mm. La comparación externa se basa en las funciones descritas por cada autor. Las mediciones corresponden únicamente a archivos de IMPRETAM.
