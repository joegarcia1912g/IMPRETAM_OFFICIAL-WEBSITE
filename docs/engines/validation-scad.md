# Validación de las muestras de ánfora y cubo infinito

Estas cuatro muestras digitales se generaron desde los [motores locales](../../web/src/engines/parametric/index.js) con sus parámetros iniciales. La [auditoría de procedencia](audit-scad.md) identifica la adaptación de Simon Waldherr para el ánfora y de Jan Pieper para el cubo. Se verificaron los archivos en Node. Quedan pendientes la apertura y el laminado en Bambu Studio y la impresión física.

## Archivos y mediciones

| Modelo | STL binario | 3MF para Bambu Studio | X × Y × Z (mm) | Triángulos | Volumen geométrico (cm³) |
| --- | --- | --- | --- | ---: | ---: |
| Ánfora | [1 401 684 bytes](../../examples/studio/anfora.stl) | [269 238 bytes](../../examples/studio/anfora.3mf) | 88 × 88 × 145 | 28 032 | 61.488 |
| Cubo infinito | [652 884 bytes](../../examples/studio/infinito.stl) | [138 842 bytes](../../examples/studio/infinito.3mf) | 83 × 41 × 20 | 13 056 | 58.735 |

Las medidas corresponden a la geometría sin escalar. Para estimar gramos y tiempo de impresión hay que elegir impresora, material, paredes, relleno y demás ajustes de laminado.

- **Ánfora.** Cuello exterior de 34 mm, boca exterior de 48 mm, fondo y pared radial de 2 mm. Un sólido de color `#DB7961`.
- **Cubo infinito.** Ocho bloques de 20 mm separados 1 mm, con ocho bisagras y holgura nominal de 0.4 mm. La distancia mínima medida entre grupos es de 0.2 mm en los pequeños apoyos integrados. El 3MF contiene dos partes con ocho sólidos cada una. Los bloques usan `#564AC7` y los conectores usan `#FE9A2D`.

## Reproducción y pruebas automáticas

Se usó Windows x64, Node 24.18.0, Manifold 3.3.2, Three.js 0.187.0 y fflate 0.8.4. Desde la raíz del proyecto, instalar las dependencias con `npm ci` y ejecutar `node web/tests/parametric.test.mjs`. La [prueba](../../web/tests/parametric.test.mjs) cubre valores iniciales, extremos y mixtos. Comprueba medidas, sólidos cerrados, volumen positivo, ubicación sobre la cama, espesor de boca y separación de las piezas. Incluye tres rechazos para entradas inválidas.

Para generar muestras independientes, usar una sesión de Node con módulos ES desde la raíz. Este ejemplo conserva las muestras existentes y escribe en un directorio temporal nuevo.

```js
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parametric } from './web/src/engines/parametric/index.js'
import { stl, mf } from './web/src/export/export.js'

const output = mkdtempSync(join(tmpdir(), 'impretam-scad-'))
for (const id of ['anfora', 'infinito']) {
  const model = await parametric[id].build()
  for (const [ext, file] of [['stl', stl(model)], ['3mf', mf(model, 'bambu')]]) {
    writeFileSync(join(output, id + '.' + ext), new Uint8Array(await file.arrayBuffer()))
  }
}
console.log(output)
```

Para las cuatro muestras adjuntas se comprobó además lo siguiente.

1. El analizador de STL verificó las aristas, el área y el volumen. Las superficies medidas fueron 652.693 cm² para el ánfora y 260.021 cm² para el cubo.
2. Se descomprimieron los 3MF y se revisaron las entradas del modelo, las relaciones y `Metadata/model_settings.config`. Coincidieron las cantidades de partes y triángulos previstas. La reimportación con `read3MF` y Manifold dio sólidos válidos, con una diferencia de volumen respecto al STL inferior a 0.0001 cm³.
3. Se compararon los bytes guardados con los datos exportados en memoria. Los tiempos siguientes corresponden a una ejecución local con las dependencias cargadas y excluyen la escritura en disco.

| Modelo | Construcción (ms) | Exportación STL (ms) | Exportación 3MF Bambu (ms) |
| --- | ---: | ---: | ---: |
| Ánfora | 10.1 | 11.0 | 92.3 |
| Cubo infinito | 160.7 | 6.8 | 41.5 |

## Pendiente en Bambu Studio

- [ ] Abrir cada 3MF y comprobar que no solicita reparación. Importar también el STL en milímetros y comparar dimensiones, orientación y ubicación a Z = 0.
- [ ] Mantener la escala al 100 %. Confirmar las partes y reasignar los filamentos a las ranuras disponibles. El STL carece de asignaciones de color.
- [ ] Laminar el ánfora y revisar el fondo, la continuidad de las paredes, los voladizos del cuello y la abertura de la boca.
- [ ] Conservar los dos grupos del cubo en sus posiciones relativas. Probar 0.2 mm desde la primera capa y sin soportes automáticos. Inspeccionar en la vista por capas el aire entre piezas, los pivotes y las zonas de puente antes de imprimir.
- [ ] Registrar impresora, boquilla, perfil, material, versión del laminador, tiempo, consumo y advertencias.

## Pendiente en el taller

- [ ] Medir altura, boca y espesor de una muestra impresa del ánfora. Comprobar estabilidad y acabado. Si se pretende usar con agua, evaluar por separado su estanqueidad.
- [ ] Medir el cubo desplegado y verificar que las ocho articulaciones se muevan sin roturas ni piezas soldadas. Completar varios ciclos de plegado y anotar cualquier interferencia.
- [ ] Guardar las observaciones de la prueba con el perfil usado y revisar las tolerancias antes de ofrecer una impresión funcional.
