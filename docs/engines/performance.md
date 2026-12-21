# Rendimiento, pruebas y limitaciones

Mediciones locales del 21 de diciembre de 2026. Entorno Windows x64, Node.js 24.18.0 y Chrome sin interfaz gráfica con renderizado por software. Los tiempos varían con el equipo, la caché y la imagen. Son observaciones de desarrollo.

## Carga de la página

Se sirvió el paquete de Pages por HTTP local con caché de archivos estáticos y se registraron las peticiones con Playwright. La portada mostró 40 herramientas. No solicitó el editor, Three.js, fuentes 3D, motor WASM, workers ni las licencias diferidas. La actualización visual posterior usa 40 [imágenes WebP](catalog-images.md) con carga diferida. En conjunto ocupan 777 816 bytes. Los recursos gráficos anteriores de la portada de herramientas ocupaban 841 708 bytes.

| Archivo en la salida de Pages | Bytes sin comprimir | Cuándo se usa |
| --- | ---: | --- |
| JavaScript de entrada | 81 001 | Portada |
| Taller | 200 673 | Primer editor |
| Worker de imagen | 105 428 | Primer trazado de imagen o SVG |
| Worker del cubo | 47 399 | Primera generación del cubo |
| Manifold WASM | 476 297 | Booleanas del cubo o Flexis |

El usuario abre el editor con un visor y generadores compartidos. La primera apertura aún carga Three.js, el paquete de geometría y las tipografías del taller. Las tipografías suman cerca de 889 kB sin comprimir y son una oportunidad de optimización. Los dos workers tienen lanzadores de unos 144 bytes cada uno. El WASM de Manifold se reutiliza. Las dependencias de worker se empaquetan para su contexto aislado.

Desde la portada, en una secuencia con la caché local habilitada, el tiempo hasta mostrar medidas y habilitar la exportación fue de 234 ms para el primer llavero de imagen, 319 ms para el cubo, 86 ms para el jarrón y 90 ms para la placa. Cambiar el color de los bloques después de construir el cubo produjo cero solicitudes HTTP adicionales. Las medidas no simulan una red móvil ni un despliegue de Cloudflare. Se recomienda conservar la caché de archivos con hash y revalidar el HTML. El procesamiento y la descarga de diseños se realizan en el navegador.

## Cálculo y geometría

Los tiempos siguientes miden una ejecución local de la construcción con los módulos de prueba. La carga de los módulos y la exportación se miden por separado del cálculo. Los ensayos de imagen usan dos motivos internos de 96 × 68 píxeles. Los tiempos iniciales pueden incluir la preparación de Clipper y la compilación de JavaScript.

| Herramienta | Resolución de salida | Triángulos en STL | Tiempo de generación |
| --- | --- | ---: | ---: |
| Imagen | 32 / 64 / 96 px | 712 / 1 120 / 1 536 | 33.3 / 17.7 / 9.8 ms |
| Insignia | 32 / 64 / 96 px | 428 / 748 / 1 100 | 5.0 / 3.8 / 6.4 ms |
| Jarrón decorativo | Liso | 28 032 | 6.1 ms |
| Jarrón decorativo | Diamante | 74 112 | 11.0 ms |
| Florero | Pétalos | 81 792 | 15.2 ms |
| Florero | Ondas | 126 720 | 23.1 ms |
| Cubo | Parámetros iniciales | 13 056 | 234 ms |

Para los dos jarrones se indica la mediana de 11 construcciones en Node después de una de calentamiento. Estas medidas excluyen la visualización. Las seis miniaturas de relieve se calculan localmente y se reutilizan al cambiar de color.

El trazado reduce por cobertura y conserva las medidas exteriores del dibujo al cambiar el detalle. Une segmentos contiguos de cada fila antes de recortar el borde. Se comprueba que una cruz de un píxel siga visible al reducirla y que se avise si se pierde más del 35 % de la cobertura relativa de un tono. Una reducción extrema puede perder detalles pequeños sin activar ese umbral.

Se reservó WebAssembly para la geometría sólida del cubo, con Manifold ya instalado y usado en Flexis. La generación del cubo tiene un coste apreciable y se ejecuta en segundo plano. No se comparó contra un algoritmo idéntico en JavaScript, por lo que no se atribuye un factor de aceleración. El perfil de revolución y la triangulación final de los relieves se ejecutan en JavaScript. El análisis de píxeles y las uniones poligonales de imagen se envían a un worker. No se añadió otro motor de CAD ni un intérprete de OpenSCAD.

Se conservan como máximo el último trazado y los últimos bloques por sesión. El cambio de color del cubo reutiliza las posiciones e índices. Se cancela el worker anterior al reemplazar una generación y se liberan los recursos gráficos al retirar una vista previa. Para imágenes se revoca el URL temporal al terminar la lectura. La compresión 3MF y el empaquetado del ZIP siguen en el hilo principal y pueden producir pausas en equipos modestos.

## Límites de operación

| Entrada | Control |
| --- | --- |
| PNG o JPEG | Firma y dimensiones antes de decodificar. Máximo 12 MB, 16 millones de píxeles y 8 192 por eje. |
| SVG | UTF-8 hasta 1 MB. Lista permitida de grupos, formas, trazos, transformaciones y colores. Se reconstruye un documento limpio sin vínculos, scripts, recursos externos, eventos ni entidades. Convertir texto a trazos. |
| Imagen del proyecto | Máximo 192 × 192 en RGBA. Se validan longitud, dimensiones y codificación. La rasterización limita la precisión vectorial. |
| Relieve | 32, 64, 96 o 192 px por lado mayor según la fuente. 1 500 tramos, 150 contornos, 5 000 vértices y 12 s de trazado. Separación de 0.04 a 0.30 mm. Una celda debe conservar al menos 0.15 mm. |
| Cubo | Lado de 20 a 32 mm y holgura de 0.30 a 0.55 mm. Límite de 30 s de cálculo por worker. |
| Lote | 1 a 10 variantes, 500 000 triángulos totales y 32 MiB de archivos antes de crear el ZIP. La revisión identifica variantes inválidas y bloquea la descarga hasta corregirlas. Se reutilizan geometrías ya procesadas cuando se repite un valor. |
| Mallas importadas en el editor | STL hasta 32 MB, 3MF y OBJ hasta 24 MB. El revisor de STL es independiente. El editor de escala importa geometría, sin conservar los materiales del modelo original. |

## Pruebas y pendientes

La suite de Node cubre el contrato, parámetros, perfiles, proyectos, cuantización, límites, cancelación, mallas y exportaciones. Los [archivos guardados](../../examples/studio/README.md) también se leen desde disco. En Chrome se probaron el catálogo, los 33 generadores, entradas válidas y rechazadas, cambio de boquilla, historial, cotización con descarga 3MF y lote de tres variantes. Se probaron los siete editores NFC, los tres diámetros, la recuperación tras un arrastre inválido y la posición de las cavidades en los archivos. La emulación móvil de Chrome incluyó vistas de 390 px. Los seis acabados del jarrón y del florero se comprobaron mediante cortes transversales, mallas cerradas, altura y diámetro exterior. La prueba de navegador se realizó localmente y no añade una dependencia de Playwright al repositorio.

Los perfiles no analizan todas las trayectorias del laminador ni garantizan el espesor mínimo de cada superficie libre. No se ha comprobado la impresión en una A1 ni la interpretación del 3MF en Bambu Studio. Quedan pendientes la medición física y la prueba de las bisagras y la separación de filamentos. El control de colores es conservador por modelo, sin simulación de cambios por capa. No se ha realizado una prueba de carga en Cloudflare.
