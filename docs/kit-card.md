# De un modelo 3D a una Kit Card

[Abre el editor](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#crear/kitcard) y cambia de **Tarjeta** a **Armado** o **Despiece** para ver cómo encajan las piezas. Prueba el tiburón, el avión o el dinosaurio antes de importar tu modelo.

## Elegir la forma

- En **Diseño**, sube un STL, OBJ o 3MF cerrado de hasta 24 MB. El navegador calcula la silueta lateral de un cuerpo y corta secciones transversales. El resultado es una versión estilizada con huecos entre secciones. La pintura y los materiales del archivo de origen se sustituyen por la paleta del kit.
- Elige entre 3 y 12 piezas en total, incluido el lomo. El largo se refiere a la figura armada. El marco suele ocupar más espacio. Al cambiar de eje se recalculan el tamaño y las ranuras.
- Si un corte atraviesa picos, huecos o zonas muy delgadas, el editor busca una posición cercana con superficie suficiente para el encaje. Si una sección queda dividida se conserva el fragmento más grande y se muestra un aviso. Cambia de eje, reduce el número de piezas o aumenta el largo si falta un detalle importante.
- Un modelo muy plano, abierto o con muchas partes aisladas puede necesitar preparación en un editor 3D. La comprobación geométrica no garantiza que la figura se sostenga por sí sola.

## Preparar una prueba

1. Empieza con 1.8 mm de espesor y 0.20 mm de holgura **total**. La ranura resultante mide 2.00 mm. Usa **Probar ajuste** para descargar una placa y una lengüeta en un solo STL.
2. Lamina la probeta al 100 % con los mismos ajustes y filamento que usarás para la tarjeta. Una vez fría, inserta la lengüeta de canto. Si se atora, aumenta la holgura. Si queda floja, redúcela. Repite en pasos de 0.05 mm.
3. En **Impresora**, configura la cama, el margen por lado y el ancho de los puentes que unen las piezas al marco. Se prueba también un giro de 90°. Si la tarjeta no cabe, **Ajustar a la cama** modifica el largo conservando el espesor y la holgura. Si sigue excediendo el área disponible, reduce las piezas o usa otra cama.
4. En **Colores**, pulsa una pieza para elegir el color principal y el del detalle. Selecciona el mismo filamento para ambos si quieres un solo tono. Las dos zonas atraviesan el espesor. El marco comparte la paleta de cuatro filamentos, así que ninguna capa exige un quinto color.

## Exportar y armar

- **3MF** conserva las zonas de color. Verifica la asignación de filamentos en Bambu Studio y mantén juntas las partes del mismo objeto.
- **STL** reúne el marco, los puentes y las piezas en una sola malla monocromática.
- **Guía de armado** descarga un HTML autónomo con las posiciones y las piezas numeradas. Ábrelo en el navegador o imprímelo antes de separar las piezas.
- **Proyecto editable** guarda los parámetros y el archivo importado en un `.kitcard`. Para reabrirlo usa **Abrir** en Kit Card. Puedes [guardar una copia en una carpeta sincronizada](guardado.md).

En el laminador revisa especialmente la primera capa, las puntas, las ranuras y la continuidad de los puentes. Deja espacio para el borde de adhesión y la torre de purga, que dependen de tu perfil. Evita escalar en el laminador porque también cambiarían las ranuras. Separa las piezas del marco y retira cualquier rebaba antes de encajar cada sección en la posición indicada.

Las pruebas automáticas verifican la geometría digital. El ajuste real, la facilidad para separar los puentes y la resistencia de cada material quedan pendientes de validación física.
