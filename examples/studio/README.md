# Muestras de ImpreTam Studio

Los ocho archivos se generaron localmente con los parámetros iniciales de los cuatro editores. Cada fila corresponde al mismo modelo en dos formatos. El STL sirve para revisar la geometría combinada. El 3MF incluye materiales y asignaciones de filamento para Bambu Studio.

| Modelo | STL | 3MF | Medidas X × Y × Z en mm | Volumen en cm³ | Filamentos |
| --- | --- | --- | --- | ---: | ---: |
| Llavero de paisaje | [Descargar](imagen.stl) | [Descargar](imagen.3mf) | 61 × 39 × 2.8 | 5.370 | 4 |
| Placa con insignia | [Descargar](vector.stl) | [Descargar](vector.3mf) | 85 × 61.67 × 2.8 | 11.960 | 4 |
| Ánfora | [Descargar](anfora.stl) | [Descargar](anfora.3mf) | 88 × 88 × 145 | 61.488 | 1 |
| Cubo infinito | [Descargar](infinito.stl) | [Descargar](infinito.3mf) | 83 × 41 × 20 | 58.735 | 2 |

La [insignia SVG](insignia.svg) permite probar la carga de un archivo real. Se dibuja con tres trazos cerrados. En la placa de muestra se usa la versión geométrica interna de este mismo motivo a 64 px. El suavizado del navegador al cargar el SVG puede cambiar ligeramente los tonos de los bordes.

## Procedencia y derechos

- El paisaje y la insignia se diseñaron en IMPRETAM. La licencia de un cuantizador se aplica a su código. El cliente conserva las condiciones de uso de su propia imagen.
- El ánfora adapta el perfil de [Simon Waldherr](../../third-party/licenses/openscad-examples.txt). El cubo adapta los bloques y articulaciones de [Jan Pieper](../../third-party/licenses/sturdy-infinity-cube.txt). Los cambios están identificados en los avisos enlazados. Al redistribuir las adaptaciones, conserva los avisos de autor y permiso correspondientes.
- No se utilizaron STL, fotografías ni SVG de los repositorios externos. El autor del cubo menciona condiciones CC BY para objetos publicados en Thingiverse. Se excluyeron esas mallas, como documenta la [auditoría](../../docs/engines/audit-scad.md). El [registro](../../THIRD_PARTY_NOTICES.txt) distingue bibliotecas, recursos y modelos.

## Validación digital y de taller

Ejecuta `node web/tests/studio-samples.test.mjs` desde la raíz para volver a leer los archivos guardados. La prueba contrasta dimensiones y volúmenes de ambos formatos, mallas cerradas, filamentos y separación de los grupos. Para regenerar las muestras de relieve usa `cd web` y `node tests/studio.test.mjs --samples`. Véanse la [reproducción y mediciones de los modelos paramétricos](../../docs/engines/validation-scad.md).

Las pruebas digitales no garantizan la impresión. Queda pendiente registrar los siguientes resultados con Bambu Studio y una impresora física.

1. Abrir por separado cada STL y cada 3MF al 100 % en milímetros. Anotar la versión del programa, el perfil de A1, el diámetro de boquilla y si solicita reparar la malla.
2. En 3MF conservar la posición relativa de las piezas y asignar los filamentos de AMS Lite. Revisar que los tres tonos del dibujo empiezan en Z = 2 mm. Comprobar los huecos entre colores en la vista por capas y comparar con el STL sin color.
3. Laminar con las dos boquillas previstas, revisando áreas descartadas, primera capa, soportes y tiempo. Para el cubo comprobar los apoyos y que no se rellenen las articulaciones. La [guía del cubo](../../docs/engines/validation-scad.md) indica los puntos críticos.
4. Imprimir primero una muestra de ajuste. Medir con calibrador las dimensiones exteriores, el orificio de 4 mm y la altura de relieve de 0.8 mm. Revisar transferencia de color, continuidad de pared y movimiento de las bisagras sin forzar. Anotar material, configuración de laminado, medidas reales y fallos antes de autorizar producción.
