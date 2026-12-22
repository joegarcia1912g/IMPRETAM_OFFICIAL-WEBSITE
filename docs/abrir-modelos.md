# Abrir modelos y elegir una pieza

Hay tres entradas al mismo selector en IMPRETAM.

- [Imprime tu modelo](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#imprime) permite importar un enlace o archivos locales para abrir el visor.
- En el [visor 3D](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#crear/stl) pulsa **Pegar enlace o abrir ZIP**. Después puedes pasar el archivo original al revisor con **Revisar impresión**.
- El [revisor de impresión](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#revisar-stl) analiza la malla seleccionada. Desde el resultado puedes volver al visor con la geometría revisada.

## Enlaces de MakerWorld y Printables

Pega el enlace HTTPS y pulsa **Importar**. En las páginas de proyecto reconocidas se buscan enlaces públicos a modelos en el HTML y los datos publicados por la página. Si hay una descarga inequívoca se abre automáticamente. Para un enlace con un perfil de MakerWorld específico, se requiere que la descarga esté asociada a ese perfil. Cuando hay varias opciones, se muestra la lista para elegir. Los enlaces directos con extensión compatible se descargan en memoria y se valida el contenido.

El navegador puede bloquear el acceso entre sitios, incluso para un modelo gratuito. También hay descargas que requieren iniciar sesión, aceptar condiciones o elegir un perfil. IMPRETAM no usa tus cookies de esos sitios ni inicia sesión en tu nombre.

Si el sitio impide la descarga directa, hay varias opciones.

- **Pedir revisión por WhatsApp** prepara una solicitud con el enlace público y el perfil elegido, sin los parámetros de seguimiento. Puedes dejar el campo vacío para pedir todas las placas o indicar los números concretos. El taller deberá comprobar el acceso y las condiciones del modelo. Este paso no descarga el archivo ni confirma un precio o pedido.
- **Abrir automáticamente el 3MF al descargarlo** aparece en navegadores compatibles. Elige una subcarpeta del proyecto antes de descargar y guarda ahí los archivos desde el sitio de origen. Durante diez minutos el selector busca cambios en ese nivel de la carpeta. Abre el primer 3MF nuevo o actualizado y presenta una lista para otros archivos. Puedes detenerlo en cualquier momento.
- **Abrir descarga** permite elegir el archivo o arrastrarlo desde el equipo. Puedes incluir un ZIP cerrado.

## Placas de impresión

Cuando el 3MF contiene las asignaciones de Bambu Studio u OrcaSlicer, el selector muestra primero las placas completas y sus miniaturas disponibles. Elige una placa en el menú para ver también las piezas que le pertenecen. La vista de proyecto completo permite acceder a objetos sin asignación fiable. Las placas se convierten a STL sin color respetando la orientación de impresión. Las medidas de una placa excluyen la distancia hasta las demás.

Para pasar a otra placa del mismo archivo usa **Cambiar placa o pieza** en el visor o revisor. El navegador mantiene la referencia al 3MF durante la selección. Si recargas la página o abres un proyecto guardado a partir de una sola pieza STL, puede ser necesario volver a elegir el original.

## Paquetes con varios modelos

- **ZIP hasta 180 MB**. Se muestran los modelos compatibles, también en subcarpetas. Elige uno para extraerlo, abrirlo o descargarlo por separado. No se ejecutan archivos del paquete ni se abren otros ZIP anidados.
- **3MF hasta 80 MB**. Elige el conjunto o una pieza. El selector aplica las unidades y transformaciones a cada instancia. El visor conserva la información de pintura al abrir una instancia compatible en el editor original, de hasta 24 MB y 600 000 triángulos. Las piezas internas, los archivos mayores y el revisor usan una conversión geométrica a STL sin colores. Si varias partes comparten caras, se intenta unir los sólidos válidos en conjuntos de menos de 200 000 triángulos. El tamaño de la descarga puede variar. En archivos con defectos o conjuntos muy densos comprueba también las piezas por separado.
- **OBJ hasta 24 MB**. Ábrelo en el visor. El revisor directo acepta STL y geometría extraída de 3MF.
- **STL binario hasta 160 MB y 3 millones de triángulos**. Por encima de 600 000 triángulos el visor prepara una representación ligera que puede omitir detalles pequeños. Las medidas, la descarga y el análisis usan el original. La edición y la cotización automática requieren una copia más ligera. Para STL ASCII el límite es de 32 MB y 600 000 triángulos.

Consulta la [guía de comprobaciones de impresión](revision-stl.md) para interpretar el resultado. Para repetir en Node las mediciones con uno, dos y tres millones de triángulos, ejecuta `npm run test:large --prefix web` desde la raíz del proyecto.
