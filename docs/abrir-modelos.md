# Abrir modelos y elegir una pieza

## Archivos de tu dispositivo

Selecciona o arrastra los archivos. El navegador procesa el modelo en tu dispositivo. Si solo tienes el enlace, descarga antes el archivo desde el sitio de origen o solicita una cotización por WhatsApp.

- En [Imprime tu modelo](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#imprime) pulsa **Elegir archivos** para revisar las medidas y cotizar.
- En el [visor 3D](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#crear/stl) abre el archivo o ZIP. Puedes pasar el modelo al revisor con **Revisar impresión**.
- En el [revisor de impresión](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#revisar-stl) analiza la malla seleccionada. Desde el resultado puedes volver al visor con la geometría revisada.

## Cotización con un enlace

En **Imprime tu modelo**, despliega **Cotizar por WhatsApp con un enlace**. Introduce la dirección HTTPS de un proyecto de MakerWorld o Printables. Para pedir placas específicas escribe sus números, por ejemplo `1, 3-5`. Deja el campo vacío si quieres cotizar todas.

Pulsa **Abrir WhatsApp** para revisar el mensaje y decidir si lo envías. Incluye la página del modelo, el perfil numérico de MakerWorld si está indicado y la selección de placas. Se omiten los parámetros de seguimiento. La web no consulta el sitio de origen ni descarga el modelo. El taller debe verificar la disponibilidad, las condiciones de uso y el precio.

## Placas de impresión

Cuando el 3MF contiene las asignaciones de Bambu Studio u OrcaSlicer, el selector muestra primero las placas completas y sus miniaturas disponibles. Elige una placa en el menú para ver también las piezas que le pertenecen. La vista de proyecto completo permite acceder a objetos sin asignación fiable. Las placas se convierten a STL sin color respetando la orientación de impresión. Las medidas de una placa excluyen la distancia hasta las demás.

Si el archivo ofrece varias opciones, usa **Cambiar placa o pieza** en el visor o revisor. El navegador mantiene la referencia al 3MF durante la selección. Si recargas la página o abres un proyecto guardado a partir de una sola pieza STL, puede ser necesario volver a elegir el original.

## Paquetes con varios modelos

- **ZIP hasta 180 MB**. Se muestran los modelos compatibles, también en subcarpetas. Elige uno para extraerlo, abrirlo o descargarlo por separado. No se ejecutan archivos del paquete ni se abren otros ZIP anidados.
- **3MF hasta 80 MB**. Elige el conjunto o una pieza. El selector aplica las unidades y transformaciones a cada instancia. El visor conserva la información de pintura al abrir una instancia compatible en el editor original, de hasta 24 MB y 600 000 triángulos. Las piezas internas, los archivos mayores y el revisor usan una conversión geométrica a STL sin colores. Si varias partes comparten caras, se intenta unir los sólidos válidos en conjuntos de menos de 200 000 triángulos. El tamaño de la descarga puede variar. En archivos con defectos o conjuntos muy densos comprueba también las piezas por separado.
- **OBJ hasta 24 MB**. Ábrelo en el visor. El revisor directo acepta STL y geometría extraída de 3MF.
- **STL binario hasta 160 MB y 3 millones de triángulos**. Por encima de 600 000 triángulos el visor prepara una representación ligera que puede omitir detalles pequeños. Las medidas, la descarga y el análisis usan el original. La edición y la cotización automática requieren una copia más ligera. Para STL ASCII el límite es de 32 MB y 600 000 triángulos.

Consulta la [guía de comprobaciones de impresión](revision-stl.md) para interpretar el resultado. Para repetir en Node las mediciones con uno, dos y tres millones de triángulos, ejecuta `npm run test:large --prefix web` desde la raíz del proyecto.
