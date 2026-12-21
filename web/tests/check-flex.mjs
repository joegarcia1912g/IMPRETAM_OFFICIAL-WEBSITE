// Ejecutar con node check-flex.mjs. Todos los datos se generan en memoria.
import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { strFromU8, unzipSync } from 'fflate'
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { generate } from '../src/flex/engine.js'
import { stl, mf } from '../src/export/export.js'

const defaults = {
  positions: [0.28, 0.405, 0.53, 0.655, 0.78],
  gap: 0.4,
  radius: 3.35,
  auto: true,
  scale: 100,
  axis: 'auto',
  flip: false,
  trim: 0,
  turns: 5,
  wall: 2,
  links: 2,
  fins: 6,
  angle: 100,
  raw: false,
}

const examples = [
  ['joints', 'ajolote', 6, { positions: [0.402, 0.512, 0.623, 0.782, 0.887] }],
  ['joints', 'dragon', 6, { positions: [0.3, 0.524, 0.624, 0.794, 0.894] }],
  ['joints', 'tiburon', 5, { positions: [0.231, 0.569, 0.675, 0.781] }],
  ['joints', 'capsula', 6],
  ['spring', 'limon', 1],
  ['spring', 'manzana', 1],
  ['spring', 'dado', 1],
  ['twist', 'manzana', 2],
  ['twist', 'limon', 2],
  ['twist', 'dado', 2],
  ['buddy', 'vaso', 5],
  ['buddy', 'dado', 5],
  ['buddy', 'manzana', 5],
  ['buddy', 'limon', 5],
]

function makeModel({ meshes }) {
  const model = new Group()
  for (const [index, { pos, ix }] of meshes.entries()) {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    geo.setIndex(new BufferAttribute(ix, 1))
    const color = index % 2 ? 0x2fa7bd : 0xf389bf
    model.add(new Mesh(geo, new MeshStandardMaterial({ color })))
  }
  return model
}

function checkParts(M, result, count) {
  const { meshes, gap, pivots, chains } = result
  assert.equal(meshes.length, count, 'Cantidad de cuerpos incorrecta')
  if (count > 1) assert(Number.isFinite(gap) && gap > 0.27, 'Holgura insuficiente')
  const solids = meshes.map(({ pos, ix }) => {
    const body = new M.Manifold(new M.Mesh({ numProp: 3, vertProperties: pos, triVerts: ix }))
    assert.equal(body.status(), 'NoError', 'Sólido con errores')
    assert.equal(body.decompose().length, 1, 'Fragmento separado')
    assert(body.volume() > 0.01, 'Volumen nulo o invertido')
    assert(Math.abs(body.boundingBox().min[2]) < 1e-4, 'Pieza sin apoyo en la cama')
    return body
  })
  for (let i = 1; i < count; i++) {
    for (let j = 0; j < i; j++) {
      assert(solids[i].minGap(solids[j], 1) > 0.27, 'Piezas exportadas demasiado juntas')
      assert(solids[i].intersect(solids[j]).volume() < 0.0001, 'Interferencia en reposo')
    }
  }
  if (result.twistRate) {
    const [core, shell] = solids
    for (const fraction of [0.05, 0.15, 0.3, 0.8]) {
      const dz = fraction * core.boundingBox().max[2]
      const lifted = core.rotate(0, 0, result.twistRate * dz).translate(0, 0, dz)
      assert(shell.intersect(lifted).volume() < 0.0001, 'El núcleo helicoidal se atasca al subir')
    }
  }
  if (!pivots) return
  assert.equal(pivots.length, count - 1)
  // Comprobar cada par adyacente en ambos sentidos de giro.
  for (const chain of chains ?? [pivots.map((_, i) => i + 1)]) {
    let previous = solids[0]
    for (const index of chain) {
      const [x, y] = pivots[index - 1]
      for (const angle of [-12, 12]) {
        const bent = solids[index].translate(-x, -y, 0).rotate(0, 0, angle).translate(x, y, 0)
        assert(previous.intersect(bent).volume() < 0.0001, 'Interferencia al girar una bisagra')
      }
      previous = solids[index]
    }
  }
  if (chains) {
    // Abrir las piernas en sentidos opuestos aplicando el giro de toda su cadena.
    const moved = [solids[0]]
    for (const chain of chains) {
      for (const [k, index] of chain.entries()) {
        let body = solids[index]
        for (let j = k; j >= 0; j--) {
          const [x, y] = pivots[chain[j] - 1]
          body = body
            .translate(-x, -y, 0)
            .rotate(0, 0, Math.sign(x) * 10)
            .translate(x, y, 0)
        }
        for (const other of moved)
          assert(other.intersect(body).volume() < 0.0001, 'Interferencia al abrir las piernas')
        moved.push(body)
      }
    }
    assert.equal(moved.length, count)
  }
}

async function checkFormats(result) {
  const model = makeModel(result)
  const binary = await stl(model).arrayBuffer()
  const data = new DataView(binary)
  const expected = result.meshes.reduce((n, { ix }) => n + ix.length / 3, 0)
  assert.equal(data.getUint32(80, true), expected, 'Cantidad de caras STL incorrecta')
  assert.equal(data.byteLength, 84 + 50 * expected, 'Tamaño STL incorrecto')

  const files = unzipSync(new Uint8Array(await mf(model).arrayBuffer()))
  assert(files['[Content_Types].xml'] && files['_rels/.rels'], 'Paquete 3MF incompleto')
  const xml = strFromU8(files['3D/3dmodel.model'])
  assert.match(xml, /<model [^>]*unit="millimeter"/)
  assert.match(xml, /<build>\s*<item objectid="2"/)
  const palette = [...xml.matchAll(/<base [^>]*displaycolor="#[0-9a-f]{6}"/gi)]
  assert.equal(palette.length, Math.min(result.meshes.length, 2))
  const points = []
  for (const [, x, y, z] of xml.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)) {
    assert([+x, +y, +z].every(Number.isFinite), 'Coordenadas inválidas')
    points.push(new Vector3(+x, +y, +z))
  }

  const faces = /<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)" pid="1" p1="(\d+)"/g
  const ab = new Vector3(),
    ac = new Vector3(),
    normal = new Vector3()
  const edges = new Map()
  let n = 0
  const read = (k) => data.getFloat32(84 + 50 * n + 4 * k, true)
  for (const [, a, b, c, material] of xml.matchAll(faces)) {
    assert(+material < palette.length, 'Material inexistente')
    const ids = [+a, +b, +c]
    for (let k = 0; k < 3; k++) {
      const i = ids[k],
        j = ids[(k + 1) % 3]
      assert(i !== j && i < points.length, 'Índice de vértice incorrecto')
      for (let d = 0; d < 3; d++) {
        assert(
          Math.abs(read(3 + 3 * k + d) - points[i].getComponent(d)) < 1e-5,
          'Los dos formatos difieren en posición u orientación',
        )
      }
      const edge = Math.min(i, j) * points.length + Math.max(i, j)
      const prior = edges.get(edge) ?? 0
      const direction = i < j ? 1 : -1
      assert(prior === 0 || prior === -direction, 'Arista repetida o invertida')
      edges.set(edge, prior === 0 ? direction : 2)
    }
    ab.subVectors(points[b], points[a]).cross(ac.subVectors(points[c], points[a]))
    normal.set(read(0), read(1), read(2))
    assert(normal.dot(ab) > 0, 'Triángulo sin área o normal STL incorrecta')
    n++
  }
  assert.equal(n, expected, 'El 3MF perdió triángulos')
  for (const uses of edges.values()) assert.equal(uses, 2, 'Arista abierta en 3MF')
  return { binary, n }
}

for (const [mode, sample, count, overrides] of examples) {
  try {
    const M = await Module()
    M.setup()
    const params = { ...defaults, mode, sample, ...overrides }
    const result = generate(M, params)
    checkParts(M, result, count)
    const { binary, n } = await checkFormats(result)
    // Simular la carga del ejemplo sin cortes desde un STL local.
    const source = generate(M, { ...params, raw: true })
    const upload = await stl(makeModel(source)).arrayBuffer()
    const imported = generate(M, params, upload)
    checkParts(M, imported, count)
    await checkFormats(imported)
    if (sample === 'capsula') {
      assert.throws(() => generate(M, params, binary), /varios cuerpos/)
      assert.throws(() => generate(M, params, upload.slice(0, 110)), /incompleto/)
      assert.throws(() => generate(M, { ...params, auto: false, positions: [0.4, 0.41] }), /sin espacio/)
    }
    console.log(
      '✓',
      mode,
      sample,
      '·',
      count,
      count === 1 ? 'cuerpo' : 'cuerpos',
      '·',
      n,
      'triángulos · STL, 3MF y carga STL',
    )
  } catch (error) {
    console.error(
      'Error en',
      mode,
      sample,
      '·',
      String(error.message || error).slice(0, 150),
      error.stack?.split('\n')[1]?.slice(0, 150),
    )
    process.exitCode = 1
  }
}
if (!process.exitCode) console.log('Creador de flexis verificado con', examples.length, 'ejemplos.')
