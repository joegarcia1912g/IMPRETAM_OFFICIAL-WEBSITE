# ImpreTam Studio · Motores de diseño 3D

Revisión del 21 de diciembre de 2026. El alcance de esta integración es el editor de generadores web de IMPRETAM. Se conservaron el catálogo, el visor, el editor NFC, el revisor de STL, los proyectos locales y los exportadores. El servidor de pedidos y las tarifas siguen su flujo anterior. La integración no agrega paquetes a npm.

## Auditoría y registro

| Fuente | Decisión | Evidencia |
| --- | --- | --- |
| ArkDouglas/img2keychain | Adaptación MIT del cuantizador por medianas. El mallado y la exportación usan código del taller. | [Revisión y dependencias](audit-images.md) · [Licencia](../../third-party/licenses/img2keychain.txt) |
| goldfish-g/svg23mf | Solo evaluación. La declaración MIT carece de texto completo en el árbol y hay referencias a otros autores. La entrada y el trazado son propios. | [Revisión y conflictos](audit-images.md) |
| SimonWaldherr/openscad-examples | Perfil de revolución adaptado de 10_vase2.scad, bajo MIT. | [Auditoría](audit-scad.md) · [Licencia](../../third-party/licenses/openscad-examples.txt) |
| jhpieper/sturdy-infinity-cube | Geometría articulada adaptada desde OpenSCAD bajo MIT. Se excluyen las mallas publicadas y fotografías. | [Auditoría](audit-scad.md) · [Licencia](../../third-party/licenses/sturdy-infinity-cube.txt) |

Los [avisos](../../THIRD_PARTY_NOTICES.txt) identifican las revisiones completas, titulares, licencias, recursos y asuntos pendientes. El [inventario npm](../../third-party/npm.tsv) cubre ambos archivos de bloqueo. Se puede regenerar con `node third-party/inventory.mjs` y comparar con `node third-party/inventory.mjs --check`. Hay 213 entradas. Las 77 opcionales ausentes se revisaron según su declaración en el archivo de bloqueo. Las variantes LGPL de sharp/libvips se evalúan por separado. No se agregó software GPL o AGPL.

La autorización de las fotografías de México Makers y la procedencia de otros gráficos existentes siguen pendientes de acreditar antes de su explotación comercial. Las [imágenes de las herramientas](catalog-images.md) ilustran los diseños mediante ejemplos generados con IA. Las condiciones aplicables a un archivo subido por el cliente dependen de su procedencia. Véase la [separación de derechos de las muestras](../../examples/studio/README.md).

## Arquitectura implementada

El catálogo se carga primero. Al abrir una herramienta se importa el taller. El [editor](../../web/src/editor/editor.js) registra los 33 generadores mediante su esquema de campos y su constructor. El [adaptador común](../../web/src/engines/studio.js) aísla el estado por sesión o lote. La lógica de construcción devuelve un grupo de Three.js, con coordenadas en milímetros, plano XY y eje Z vertical. Los generadores no manipulan controles del editor.

| Componente | Responsabilidad y procedencia |
| --- | --- |
| [color-quantizer](../../web/src/engines/color-quantizer/index.js) | Agrupa píxeles RGBA opacos en 1 a 4 colores. Adapta el corte por medianas de img2keychain, con histogramas y prioridad por error cuadrático. |
| [svg-to-3d](../../web/src/engines/svg-to-3d/input.js) | Valida PNG, JPEG y un subconjunto de SVG. Reconstruye un SVG restringido, conserva el alfa y guarda solo píxeles normalizados en el proyecto. Desarrollo propio. |
| [image-to-mesh](../../web/src/engines/image-to-mesh/index.js) | El [trazado](../../web/src/engines/image-to-mesh/vectorize.js) cuantiza, reduce por área, agrupa filas, une contornos con Clipper y aplica separación. El llavero y la placa comparten la extrusión de [text-models](../../web/src/geometry/text-models.js). |
| [parametric](../../web/src/engines/parametric/index.js) | Construye el ánfora por revolución de un perfil con interpolación Catmull-Rom. Genera [bloques y bisagras](../../web/src/engines/parametric/cube.js) con las booleanas de Manifold en un worker. |
| Herramientas existentes | Los [llaveros y nombres](../../web/src/geometry/text-models.js), [clickers y fidgets](../../web/src/geometry/toys.js), [cortador y formas](../../web/src/geometry/shapes.js), [decoración y organización](../../web/src/geometry/home.js) y [bloques](../../web/src/geometry/blocks.js) usan el mismo adaptador. Flexis conserva su editor y worker especializados para modelos importados. |
| Interacción | [Visor](../../web/src/editor/viewer.js), [historial](../../web/src/editor/design-history.js), [proyectos](../../web/src/editor/project-file.js), [NFC](../../web/src/editor/nfc.js) y [perfil y lotes](../../web/src/editor/studio-settings.js). |
| Salidas | [STL y 3MF](../../web/src/export/export.js) y [separación de volúmenes](../../web/src/export/export-parts.js). El STL combinado no contiene colores. El 3MF de Bambu añade piezas, colores y asignación de filamento. |

### Uso del contrato

```js
import { createEngine, assess, releaseModel } from './engines/studio.js'
import { parametric } from './engines/parametric/index.js'

const engine = createEngine(parametric.anfora)
let model
try {
  engine.initialize({ alto: 140 })
  const p = engine.updateParameters({ pared: 2.4 })
  engine.validateInput(p)
  model = await engine.generateGeometry()
  const review = assess(model, p, { printer: 'ams', nozzle: 0.4 })
  if (review.errors.length) throw Error(review.errors.join(' '))
  const stl = engine.exportSTL(model)
  const threeMF = engine.export3MF(model, 'bambu')
  console.log(stl.size, threeMF.size)
} finally {
  releaseModel(model)
  engine.dispose()
}
```

`initialize` completa los valores predeterminados. `updateParameters` fusiona los cambios y valida los campos. `generatePreview` y `generateGeometry` usan la misma malla. Se puede proporcionar una instantánea de parámetros para no depender del estado de la sesión. Los valores de archivos y proyectos también se validan al importarlos y cada constructor comprueba sus condiciones específicas. El visor toma posesión de la vista previa. Un consumidor sin visor libera su resultado mediante `releaseModel`. `dispose` cancela el trabajo y descarta la caché de la sesión.

## Flujo del taller

1. Abre **Herramientas** y elige Llavero desde imagen, SVG a 3D, Cubo infinito o Ánfora decorativa. Las rutas directas son `#crear/imagen`, `#crear/vector`, `#crear/infinito` y `#crear/anfora`.
2. En llaveros y placas hay un color para la base y hasta tres para el relieve. El control de color manual empieza con la paleta detectada. La resolución cambia el detalle conservando las medidas exteriores. El SVG se rasteriza antes del trazado, por lo que se pueden perder trazos y curvas finos.
3. Abre el perfil junto a **Crear lote**. La A1 usa un volumen nominal de 256 × 256 × 256 mm y permite elegir boquilla de 0.2 o 0.4 mm. Consulta la [guía de Bambu Lab A1 Combo](https://cdn1.bambulab.com/documentation/quick-start-b5f1a684f77/A1%20Combo%20Quick%20Start_V0%28EN%29.pdf#page=30). Se usa un límite conservador de cuatro colores distintos en el modelo completo para AMS Lite. El perfil de un filamento avisa sobre piezas multicolor. El modo libre permite exportar para otras impresoras. El mosaico empieza en modo libre si no hay una preferencia guardada.
4. El perfil se guarda en el navegador. Los avisos usan espesor, tamaño de celda y holguras conocidas. Faltan análisis de espesor local arbitrario, soportes, contracción y trayectorias reales. El perfil no escribe G-code ni cambia la configuración del laminador.
5. **Guardar** conserva un diseño local y **Descargar gratis** permite exportar el proyecto editable o la geometría. Los cambios de parámetros admiten deshacer y rehacer. Reemplazar la imagen inicia un historial nuevo. **Crear lote** varía un parámetro numérico o de texto por línea y entrega un ZIP en orden. Las variantes se generan secuencialmente, con validación y cancelación si se cierra el diálogo.
6. El taller opera en México. La cotización usa la geometría STL y una referencia de paleta. El archivo que conserva la distribución espacial es el 3MF. Para impresión a color descárgalo desde la cotización y compártelo con el taller para revisión. La página estática no lo envía automáticamente.

## Pruebas y estado de entrega

- [Resultados, rendimiento y límites](performance.md).
- [Verificación de ánfora y cubo](validation-scad.md).
- [Ejemplos descargables y validación pendiente en Bambu Studio](../../examples/studio/README.md).

Para comprobar la integración desde la raíz usa Node 24, `npm ci`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` y `npm run build:origin`. La variante Pages actualiza el directorio versionado `generated` y el índice raíz. El segundo build escribe el paquete del servidor en `web/dist`. La publicación y la validación de taller son pasos independientes.
