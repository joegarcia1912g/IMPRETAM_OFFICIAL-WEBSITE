// npm test · Pruebas locales de los generadores y archivos exportados.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { unzipSync, strFromU8 } from 'fflate'
import { Vector3 } from 'three'
import { home } from '../src/geometry/home.js'
import { toys } from '../src/geometry/toys.js'
import { shapes } from '../src/geometry/shapes.js'
import { blocks } from '../src/geometry/blocks.js'
import { stl, mf } from '../src/export/export.js'
import { designHistory, dimensionsLabel } from '../src/editor/design-history.js'

{
  const edits = designHistory()
  edits.reset({ scale: 100 })
  edits.record({ scale: 110 }, 0)
  edits.record({ scale: 125 }, 100)
  assert.equal(edits.move(false).scale, 100)
  assert.equal(edits.move(true).scale, 125)
  edits.move(false)
  edits.record({ scale: 80 }, 110)
  assert.equal(edits.canRedo, false)
  edits.reset({ scale: 100 })
  assert.equal(edits.canUndo, false)
  assert.equal(dimensionsLabel([25.4, 50.8, 12.7], true), '1 × 2 × 0.5 in')
}

// Vite convierte las tipografías ?inline en datos locales, igual que en el
// navegador. La compilación ocurre en memoria y no toca el sitio publicado.
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)),
      formats: ['es'],
    },
  },
})
const code = bundle[0].output.find((f) => f.type === 'chunk' && f.isEntry).code
const { textModels } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
)
const generators = { ...textModels, ...shapes, ...home, ...toys, bloques: blocks }

function checkFiles(binary, archive, expected) {
  const data = new DataView(binary)
  const count = data.getUint32(80, true)
  assert(count > 0, 'STL sin triángulos')
  assert.equal(count, expected, 'El STL perdió triángulos')
  assert.equal(data.byteLength, 84 + 50 * count, 'Longitud de STL incorrecta')
  const files = unzipSync(new Uint8Array(archive))
  assert(files['[Content_Types].xml'], 'El 3MF no declara los tipos de contenido')
  assert.match(strFromU8(files['_rels/.rels']), /Target="\/3D\/3dmodel\.model"/)
  const xml = strFromU8(files['3D/3dmodel.model'])
  assert.match(xml, /<model [^>]*unit="millimeter"/)
  assert.match(xml, /<build>\s*<item objectid="2"/)
  const palette = [...xml.matchAll(/<base [^>]*displaycolor="#[A-Fa-f0-9]{6}"/g)]
  assert(palette.length, 'El 3MF no tiene colores')
  const vertices = []
  let minZ = Infinity
  for (const [, x, y, z] of xml.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)) {
    assert([+x, +y, +z].every(Number.isFinite), 'Coordenadas no válidas')
    vertices.push(new Vector3(+x, +y, +z))
    minZ = Math.min(minZ, +z)
  }
  assert(Math.abs(minZ) < 1e-6, 'El modelo debe apoyarse en Z = 0')

  const edges = new Map()
  const ab = new Vector3(),
    ac = new Vector3(),
    normal = new Vector3()
  let n = 0,
    volume = 0
  const read = (k) => data.getFloat32(84 + 50 * n + 4 * k, true)
  const faces = /<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)" pid="1" p1="(\d+)"/g
  for (const [, a, b, c, material] of xml.matchAll(faces)) {
    assert(+material < palette.length, 'Índice de color fuera de rango')
    const ids = [+a, +b, +c]
    for (let k = 0; k < 3; k++) {
      const i = ids[k],
        j = ids[(k + 1) % 3]
      assert(i < vertices.length && i !== j, 'Índice de vértice incorrecto')
      // El STL y el 3MF deben describir las mismas caras y orientación.
      for (let d = 0; d < 3; d++) {
        assert(
          Math.abs(read(3 + 3 * k + d) - vertices[i].getComponent(d)) < 0.0001,
          'Las coordenadas de STL y 3MF difieren',
        )
      }
      const key = Math.min(i, j) * vertices.length + Math.max(i, j)
      const uses = edges.get(key) || 0
      assert(uses < 2 && uses !== (i < j ? 1 : -1), 'Arista repetida o invertida')
      edges.set(key, uses === 0 ? (i < j ? 1 : -1) : 2)
    }
    const p = vertices[+a]
    ab.subVectors(vertices[+b], p).cross(ac.subVectors(vertices[+c], p))
    assert(ab.lengthSq() > 1e-20, 'Triángulo sin área')
    normal.set(read(0), read(1), read(2))
    assert(normal.dot(ab) > 0, 'Normal de STL incorrecta')
    volume += p.dot(ab) / 6
    n++
  }
  assert.equal(n, expected, 'El 3MF perdió triángulos')
  for (const uses of edges.values()) assert.equal(uses, 2, 'La malla contiene bordes abiertos')
  assert(Number.isFinite(volume) && volume > 0, 'Volumen nulo o invertido')
  return volume
}

for (const [id, generator] of Object.entries(generators)) {
  try {
    const params = Object.fromEntries(generator.fields.map((f) => [f.key, f.value]))
    const model = await generator.build(params)
    let count = 0
    model.traverse((part) => {
      if (part.isMesh) count += (part.geometry.index ?? part.geometry.attributes.position).count / 3
    })
    const volume = checkFiles(await stl(model).arrayBuffer(), await mf(model).arrayBuffer(), count)
    console.log('✓', id, '·', count, 'triángulos ·', volume.toFixed(1), 'mm³')
  } catch (error) {
    console.error('Error en', id, '·', error.message)
    process.exitCode = 1
  }
}
if (!process.exitCode)
  console.log('STL y 3MF verificados en', Object.keys(generators).length, 'generadores.')
