// Ejecutar con node typography.test.mjs o añadir --extended para incluir los extremos.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)), formats: ['es'] },
  },
})
const code = bundle[0].output.find((f) => f.type === 'chunk' && f.isEntry).code
const { textModels, fontFiles } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
)

// Las superficies de colores deben compartir las mismas aristas y formar
// una sola figura cerrada. Se comparan los vértices Float32 de salida.
function closed(group) {
  const vertices = new Map(),
    edges = new Map(),
    parent = []
  const root = (n) => {
    while (parent[n] !== n) n = parent[n] = parent[parent[n]]
    return n
  }
  const id = (a, i) => {
    const key = a[i] + ',' + a[i + 1] + ',' + a[i + 2]
    if (!vertices.has(key)) {
      parent.push(vertices.size)
      vertices.set(key, vertices.size)
    }
    return vertices.get(key)
  }
  let volume = 0
  for (const m of group.children) {
    const a = m.geometry.attributes.position.array
    assert(a.every(Number.isFinite))
    for (let i = 0; i < a.length; i += 9) {
      const x = a[i],
        y = a[i + 1],
        z = a[i + 2]
      const ux = a[i + 3] - x,
        uy = a[i + 4] - y,
        uz = a[i + 5] - z
      const vx = a[i + 6] - x,
        vy = a[i + 7] - y,
        vz = a[i + 8] - z
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx
      assert(nx * nx + ny * ny + nz * nz > 1e-20, 'Triángulo degenerado')
      volume += (nx * x + ny * y + nz * z) / 6
      const abc = [id(a, i), id(a, i + 3), id(a, i + 6)]
      for (let j = 0; j < 3; j++) {
        const u = abc[j],
          v = abc[(j + 1) % 3],
          direction = u < v ? 1 : -1
        const edge = Math.min(u, v) * 10000000 + Math.max(u, v)
        const count = edges.get(edge) || 0
        assert(count === 0 || count === -direction, 'Arista repetida')
        edges.set(edge, count === 0 ? direction : 2)
        parent[root(u)] = root(v)
      }
    }
    m.geometry.dispose()
    m.material.dispose()
  }
  assert(volume > 0, 'Volumen nulo')
  assert(
    parent.every((n) => root(n) === root(0)),
    'Fragmento separado',
  )
  for (const count of edges.values()) assert.equal(count, 2, 'Arista abierta')
}

let count = 0,
  failures = 0
const extended = process.argv.includes('--extended')
function run(id, changes) {
  const model = textModels[id]
  const p = { ...Object.fromEntries(model.fields.map((f) => [f.key, f.value])), ...changes }
  count++
  try {
    closed(model.build(p))
  } catch (e) {
    failures++
    if (failures < 20) console.error(id, JSON.stringify(changes), e.message.slice(0, 150))
  }
}
for (const fuente of Object.keys(fontFiles)) {
  for (const texto of ['Sofi\u0301a', 'ÁNGEL', 'Íñigo', 'María José']) run('nombre', { texto, fuente })
  run('placa', { fuente, texto: 'mx-2026', estado: 'Tamaulipas' })
  run('placa', { fuente, texto: 'TAM-99-88', estado: 'CDMX', ancho: 50 })
  for (const forma of ['hueso', 'redonda', 'ovalada']) {
    run('mascota', { forma, fuente, texto: 'Toby' })
    run('mascota', { forma, fuente, texto: 'Ámbar', telefono: '833 123 4567', ancho: 40 })
  }
  for (const id of ['separador', 'letrero', 'vaso']) run(id, { fuente, texto: 'José' })
  if (extended) {
    for (const texto of [
      'ÁGUILA',
      'Tía',
      'Úrsula',
      'Édgar',
      'Ana Sofía',
      'Quetzalcóatl',
      'Z',
      'Ñoño',
      'MATÍAS',
      'S',
      'WIIIII',
      'José Ángel',
      'Máximo',
      'Fernanda',
      'Toby',
      'BRUNO',
      'YAHIR',
      'Erik',
      'Mía',
      'López 2026',
      'Félix',
      'A B C',
      'Guadalupe',
    ]) {
      for (const [alto, borde, orificio] of [
        [10, 1.5, 3],
        [38, 5, 7],
      ])
        run('nombre', { texto, fuente, alto, borde, orificio })
      for (const forma of ['hueso', 'redonda', 'ovalada'])
        run('mascota', { forma, fuente, texto, telefono: '+52 833 123 4567', ancho: 40 })
      run('placa', { fuente, texto, estado: 'Puebla', ancho: 50 })
    }
  }
}
console.log(
  'Tipografías verificadas',
  Object.keys(fontFiles).length,
  '· casos',
  count,
  '· fallos',
  failures,
)
if (failures) process.exitCode = 1
