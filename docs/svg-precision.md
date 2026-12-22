# Relieve a partir de SVG

En `#crear/vector`, el trazado automático toma el contorno de cada figura con relleno opaco. Admite rutas, polígonos, rectángulos, círculos, elipses y transformaciones de grupo. Para conservar trazos de un logotipo, conviértelos en contornos antes de exportarlo. Convierte también los textos en curvas.

## Cómo se forma el relieve

Las curvas se aproximan con segmentos de longitud variable. El algoritmo compara cada tramo con la curva en tres puntos y subdivide cuando se separan más de una diezmilésima del lado mayor. El resultado sigue siendo una malla de triángulos.

Cada objeto conserva su regla de relleno, `evenodd` o `nonzero`. Las figuras de delante ocultan las de detrás. Un hueco muestra el color de abajo o la base sólida. La separación seleccionada resta medio espacio a cada lado de una frontera entre tintas.

La herramienta conserva hasta tres colores de relleno más la base. Si eliges menos colores de los que tiene el dibujo, conserva los de mayor superficie visible y agrupa los demás por cercanía de color. Puedes cambiar cada tono en la paleta.

## Cuándo se usan píxeles

El editor indica el método junto a los colores. Puedes elegir «Usar la imagen en píxeles» para comparar el resultado. El trazado automático usa también la imagen si encuentra trazos, transparencias, unidades relativas, colores incompatibles, exceso de detalle o contornos que no se pueden cerrar directamente. Los filtros, referencias externas, scripts, imágenes incrustadas y textos editables se rechazan antes de la conversión.

El archivo de entrada admite hasta 1 MB. El modo vectorial procesa hasta 64 000 caracteres de SVG saneado, 96 elementos descendientes, 64 figuras con relleno y 4 000 puntos. El proyecto guarda colores, coordenadas normalizadas y una vista previa de hasta 128 px. Los archivos que pasan directamente al modo de píxeles conservan hasta 192 px. Los proyectos anteriores siguen abriendo su imagen. Vuelve a cargar el SVG de origen para obtener los contornos.

## Verificación

`node web/tests/svg-precision.test.mjs` comprueba radios de dos contornos, curvas en S, reglas de relleno, oclusión entre colores, reducción de paleta, geometría STL y reapertura del proyecto. La separación puede borrar detalles muy finos. Revisa la vista de capas del laminador antes de imprimir.
