# Auditoría de los ejemplos OpenSCAD

## Alcance y decisión

Se revisaron los árboles y archivos fuente de dos revisiones fijas de GitHub. Los dos proyectos contienen diseños paramétricos. Ninguno aporta un intérprete de OpenSCAD para el navegador. La vía recomendada es traducir exclusivamente las operaciones necesarias a los generadores locales de IMPRETAM, conservar los avisos MIT y generar las mallas con las medidas del usuario. Se excluyen los STL, las imágenes y el SVG de terceros.

| Proyecto | Revisión auditada | Componente candidato |
| --- | --- | --- |
| SimonWaldherr/openscad-examples | [`04f95ad5c64d3fc32c18635fa6ff360a1438fc9b`](https://github.com/SimonWaldherr/openscad-examples/tree/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b) | Perfil de revolución interpolado |
| jhpieper/sturdy-infinity-cube | [`e62b577e5854079e1d672a1ccc52f34db9512ff3`](https://github.com/jhpieper/sturdy-infinity-cube/tree/e62b577e5854079e1d672a1ccc52f34db9512ff3) | Construcción de cubos, articulaciones y holguras |

## OpenSCAD Examples

**Código.** La [licencia del repositorio](https://github.com/SimonWaldherr/openscad-examples/blob/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b/LICENSE#L1-L21) identifica a Simon Waldherr, 2024, y permite modificación y uso comercial con el aviso de autoría y el texto de permiso en las copias o partes sustanciales. Para una adaptación se recomienda conservar la licencia MIT completa, identificar las modificaciones y mostrar los créditos con la aplicación distribuida.

**Recursos.** El árbol contiene 13 scripts SCAD y 13 exportaciones STL. No se identificó en el árbol un permiso separado para las mallas o para [cloud.svg](https://github.com/SimonWaldherr/openscad-examples/blob/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b/cloud.svg). [El ejemplo 12](https://github.com/SimonWaldherr/openscad-examples/blob/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b/12_svg_to_stl.scad#L1-L2) importa ese SVG. Esta revisión prescinde de ambos tipos de recurso para mantener la procedencia verificable.

**Alcance técnico.** El [ejemplo 09](https://github.com/SimonWaldherr/openscad-examples/blob/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b/09_vase.scad#L1-L13) gira un perfil poligonal. El [10](https://github.com/SimonWaldherr/openscad-examples/blob/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b/10_vase2.scad#L1-L39) interpola con Catmull–Rom antes de girarlo. Se puede adaptar el segundo definiendo un perfil radial positivo, un fondo plano y una pared verificable. Conviene evitar muestras duplicadas en las uniones y comprobar el espesor y la orientación de las caras. El [ejemplo 13](https://github.com/SimonWaldherr/openscad-examples/blob/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b/13_planetary_gear_fidget_toy.scad#L1-L16) propone engranajes con tolerancia parametrizada. Integrarlo requeriría validar engrane y movimiento incluso cuando la malla esté cerrada. Queda fuera de esta selección.

**Dependencias.** Los 13 scripts revisados no declaran bibliotecas externas mediante `include` o `use`. El [script de compilación](https://github.com/SimonWaldherr/openscad-examples/blob/04f95ad5c64d3fc32c18635fa6ff360a1438fc9b/build.sh#L1-L29) usa Bash, OpenSCAD por línea de comandos y `date -r`. Su criterio de diez minutos puede dejar una malla desactualizada. No se incorpora ese proceso al servidor ni al cliente.

## Sturdy Infinity Cube

**Código.** [LICENSE](https://github.com/jhpieper/sturdy-infinity-cube/blob/e62b577e5854079e1d672a1ccc52f34db9512ff3/LICENSE#L1-L21) declara MIT y copyright 2020 de Jan Pieper. La [cabecera SCAD](https://github.com/jhpieper/sturdy-infinity-cube/blob/e62b577e5854079e1d672a1ccc52f34db9512ff3/openscad/sturdy-infinity-cube.scad#L1-L25) y el [README](https://github.com/jhpieper/sturdy-infinity-cube/blob/e62b577e5854079e1d672a1ccc52f34db9512ff3/README.md#L20-L42) incluyen el aviso de 2021. Deben conservarse ambos años y el permiso completo al distribuir la adaptación de código.

**Recursos y discrepancias.** La cabecera menciona `infinity-cube` y el README menciona `marble-run`. Ambos indican que los objetos STL en Thingiverse se ofrecen bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La discrepancia impide confirmar desde estos textos la correspondencia exacta de cada uno de los [cinco STL](https://github.com/jhpieper/sturdy-infinity-cube/tree/e62b577e5854079e1d672a1ccc52f34db9512ff3/stl) y el origen de [la fotografía](https://github.com/jhpieper/sturdy-infinity-cube/blob/e62b577e5854079e1d672a1ccc52f34db9512ff3/images/cubes.jpg). La decisión es excluir esos archivos. Si se reutilizaran objetos publicados con CC BY 4.0 habría que confirmar procedencia y licencia de cada versión, acreditar autor y fuente e indicar las modificaciones. Como medida de trazabilidad, conviene acreditar también el diseño original junto a los modelos derivados.

**Dependencias y requisitos.** [Las ocho posiciones y los apoyos](https://github.com/jhpieper/sturdy-infinity-cube/blob/e62b577e5854079e1d672a1ccc52f34db9512ff3/openscad/sturdy-infinity-cube.scad#L27-L78) se construyen con primitivas, transformaciones y operaciones booleanas de OpenSCAD. Los módulos [rcube, link y linkcut](https://github.com/jhpieper/sturdy-infinity-cube/blob/e62b577e5854079e1d672a1ccc52f34db9512ff3/openscad/sturdy-infinity-cube.scad#L80-L130) no requieren bibliotecas externas. El original advierte interferencias para cubos de lado inferior a 16 mm. Los [ajustes de impresión](https://github.com/jhpieper/sturdy-infinity-cube/blob/e62b577e5854079e1d672a1ccc52f34db9512ff3/README.md#L9-L18) del autor usan 0.2 mm incluso en la primera capa, 20 % de relleno y sin soportes del laminador. El propio diseño incluye pequeños puentes de apoyo. Cualquier cambio de holguras o eliminación de esos puentes exige una prueba física con el material y la máquina de destino.

## Criterios para integrar

- Distribuir las licencias completas junto al código adaptado y conservar los enlaces a estas revisiones. No inferir una licencia sobre el resto de la aplicación.
- Limitar las entradas a parámetros acotados e impedir la ejecución de código SCAD arbitrario. Generar datos locales, sin descargar modelos ni dependencias de GitHub durante el uso.
- Verificar STL y 3MF, dimensiones, volúmenes, espesor y holguras. Verificar la separación de cada articulación y probar movimiento en una muestra física antes de prometer una impresión funcional.
- Repetir la revisión si se actualiza alguna de las dos revisiones o se incorpora otro activo. La comprobación cubre los repositorios indicados y no sustituye una revisión de derechos de diseño o marcas.
