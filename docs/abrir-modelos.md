# Abrir modelos y elegir una pieza

Hay tres entradas al mismo selector en IMPRETAM.

- [Imprime tu modelo](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#imprime) permite importar un enlace o archivos locales para abrir el visor.
- En el [visor 3D](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#crear/stl) pulsa **Pegar enlace o abrir ZIP**. Después puedes pasar el archivo original al revisor con **Revisar impresión**.
- El [revisor de impresión](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#revisar-stl) analiza la malla seleccionada. Desde el resultado puedes volver al visor con la geometría revisada.

## Enlaces de MakerWorld y Printables

Pega el enlace HTTPS y pulsa **Importar**. En las páginas de proyecto reconocidas se buscan enlaces públicos a modelos en el HTML y los datos publicados por la página. Si el sitio permite leer la lista, elige uno de los archivos. Solo se solicita el contenido del archivo seleccionado. Para enlaces directos con extensión compatible se descarga el archivo en memoria y se valida el contenido.

El navegador puede bloquear el acceso entre sitios, incluso para un modelo gratuito. También hay descargas que requieren iniciar sesión, aceptar condiciones o elegir un perfil. IMPRETAM no usa tus cookies de esos sitios ni inicia sesión en tu nombre.

1. Pulsa **Abrir MakerWorld** y selecciona el perfil y su 3MF o los archivos originales. En **Printables** el enlace conduce a la sección de archivos.
2. Descarga el modelo desde el sitio de origen. En IMPRETAM pulsa **Elegir descarga** o arrastra los archivos. Puedes incluir un ZIP cerrado.
3. En navegadores que ofrecen **Detectar descargas en una carpeta**, elige una carpeta de proyecto antes de descargar y guarda ahí los archivos. Durante diez minutos el selector busca archivos nuevos o actualizados en ese nivel de la carpeta. No abre automáticamente su contenido. Puedes detenerlo en cualquier momento. Si el navegador restringe la carpeta Descargas, elige una subcarpeta propia o usa el selector normal.

## Paquetes con varios modelos

- **ZIP hasta 180 MB**. Se muestran los modelos compatibles, también en subcarpetas. Elige uno para extraerlo, abrirlo o descargarlo por separado. No se ejecutan archivos del paquete ni se abren otros ZIP anidados.
- **3MF hasta 80 MB**. Elige el conjunto o una pieza. El selector aplica las unidades y transformaciones a cada instancia. El visor conserva la información de pintura al abrir una instancia compatible en el editor original, de hasta 24 MB y 600 000 triángulos. Las piezas internas, los archivos mayores y el revisor usan una conversión geométrica a STL sin colores. Si varias partes comparten caras, se intenta unir los sólidos válidos en conjuntos de menos de 200 000 triángulos. El tamaño de la descarga puede variar. En archivos con defectos o conjuntos muy densos comprueba también las piezas por separado.
- **OBJ hasta 24 MB**. Ábrelo en el visor. El revisor directo acepta STL y geometría extraída de 3MF.
- **STL binario hasta 160 MB y 3 millones de triángulos**. Por encima de 600 000 triángulos el visor prepara una representación ligera que puede omitir detalles pequeños. Las medidas, la descarga y el análisis usan el original. La edición y la cotización automática requieren una copia más ligera. Para STL ASCII el límite es de 32 MB y 600 000 triángulos.

Consulta la [guía de comprobaciones de impresión](revision-stl.md) para interpretar el resultado. Para repetir en Node las mediciones con uno, dos y tres millones de triángulos, ejecuta `npm run test:large --prefix web` desde la raíz del proyecto.
