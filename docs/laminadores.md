# Abrir un modelo en el laminador

En **Exportar → Exportar archivos**, elige Bambu Studio, OrcaSlicer o PrusaSlicer. En Kit Card entra en **Exportar kit**. También se puede descargar el 3MF y abrirlo como proyecto en el laminador sin instalar ningún conector.

## Qué archivo usar

- **3MF original** conserva el proyecto completo, incluidas sus placas, pintura y ajustes, sin aplicar la escala ni los giros del visor. Úsalo para proyectos pintados en otro programa. El visor y el revisor permiten abrir el original aunque se haya seleccionado una placa.
- **Copia editada** exporta la vista actual con los colores que se pudieron leer. Se pueden perder degradados, pintura subdividida o colores de una placa extraída como STL. Revisa el aviso del visor. Una copia STL reparada contiene solo geometría.
- **Diseños creados en IMPRETAM** incluyen la paleta y las asignaciones por pieza o cara en el 3MF del laminador elegido. Revisa el perfil de impresora, los extrusores disponibles y la correspondencia con los filamentos físicos antes de imprimir.

## Desde la página publicada

1. En la [página de IMPRETAM](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/), elige tu laminador y pulsa **Conectar con** en una computadora.
2. Descarga el ZIP del conector y extráelo. Necesitas [Node.js](https://nodejs.org/) 22 o posterior y tu laminador instalado en su ubicación habitual.
3. En Windows abre **Conectar IMPRETAM.cmd**. En macOS o Linux ejecuta `node laminadores.mjs` desde la carpeta extraída.
4. Introduce en IMPRETAM los ocho dígitos de la ventana y pulsa **Abrir en**. Si el navegador pregunta por la red local, permite la conexión para ese sitio. El conector solo acepta conexiones en esta computadora. Cierra con Ctrl+C al terminar.

## Desde otra computadora con el repositorio

Descarga la rama `main` actualizada. En Windows, **Abrir IMPRETAM.cmd** inicia el taller con Node.js 24. Entra desde [127.0.0.1](http://127.0.0.1:5173/#inicio). El servidor de desarrollo ya incluye la apertura de laminadores y no requiere código.

El modelo pasa del navegador al programa local. Guarda una copia desde el laminador para conservarla. El conector programa la eliminación de su copia temporal tras una hora si sigue en ejecución. Si lo cierras antes, el archivo puede permanecer en la carpeta temporal del sistema.
