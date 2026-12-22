// Reopen files using the same fields and presets as the in-browser editor.
import assert from 'node:assert/strict'
import { build } from 'vite'
import { resolve } from 'node:path'
import { Group, Mesh, BoxGeometry } from 'three'
import { stl, mf } from '../src/export/export.js'

const entry = resolve('./check-project-entry.js').replaceAll('\\', '/')
const [bundle] = await build({
  configFile: false,
  worker: { format: 'es' },
  logLevel: 'error',
  plugins: [
    {
      name: 'check-portable-projects',
      resolveId(id) {
        if (id.endsWith('check-project-entry.js')) return entry
        // The editor exposes its real schemas, but the checkout needs no DOM here.
        if (id === './shop') return '\0skip-shop'
      },
      load(id) {
        if (id === '\0skip-shop') return 'export function orderPrint() { throw Error("unexpected checkout") }'
        if (id === entry)
          return "export {models} from './src/editor/editor.js'; export {modes,settings} from './src/flex/controls.js'; export {readProject,packProject} from './src/editor/project-file.js';"
      },
    },
  ],
  build: { write: false, target: 'es2022', rollupOptions:{output:{inlineDynamicImports:true}}, lib: { entry, formats: ['es'] } },
})
const js = bundle.output.find((f) => f.isEntry).code
const lib = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64')).catch(
  (err) => {
    throw Error(err.message)
  },
)
const { modes, settings, models, readProject, packProject } = lib
const roundtrip = async (input) => {
  const file = await packProject(input)
  const doc = await readProject(file)
  assert.equal(doc.id, input.id)
  assert.equal(doc.name, input.name)
  for (const [k, v] of Object.entries(input.p)) {
    if (k === 'archivo') continue
    assert.deepEqual(doc.p[k], JSON.parse(JSON.stringify(v)), input.id + ' ' + k)
  }
  if (input.source) {
    assert.deepEqual(
      await doc.source.arrayBuffer(),
      input.source instanceof Blob ? await input.source.arrayBuffer() : input.source,
    )
    assert.equal(doc.source.name, input.source.name || input.p.filename)
  }
  return file
}
for (const [id, { fields }] of Object.entries(models)) {
  const p = Object.fromEntries(fields.map((f) => [f.key, f.value]))
  if (['hotel', 'casita', 'estrella', 'medalla'].includes(id))
    Object.assign(p, { nfc: true, nfcX: 1.5, nfcY: -2, nfcDiametro: 25 })
  if (id === 'imagen' || id==='vector') p.arte='1:1:/wAA/w=='
  if (id === 'nombre')
    Object.assign(p, { nfc: true, nfcX: 2.31, nfcY: -1.89, nfcTipo: 'interno', nfcDiametro: 20 })
  if (id === 'mascota') Object.assign(p, { forma: 'redonda', texto: 'Cañita', fuente: 'righteous' })
  await roundtrip({ id, p, name: 'Placa · Niño de México' })
}
for (const [mode, def] of Object.entries(modes)) {
  for (const sample of def[3]) {
    const p = settings(mode, sample)
    if (mode === 'buddy') p.limbs[2] = { x: 10.5, y: -6, angle: 70, links: 2, enabled: true }
    await roundtrip({ id: 'flexi', p, name: sample })
  }
}
const model = new Group()
model.add(new Mesh(new BoxGeometry(65, 25, 15)))
const files = [
  new File([stl(model)], 'test.stl'),
  new File([mf(model)], 'Prueba.3mf'),
  new File(['v 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\nf 1 3 2\nf 1 2 4\nf 2 3 4\nf 3 1 4\n'], 'Pirámide.obj'),
]
let last
for (const source of files) {
  await roundtrip({
    id: 'stl',
    name: 'Visor',
    p: { escala: 137, X: 30, Y: -25, Z: 0, color: '#ff9Bc0', archivo: model },
    source,
  })
  const p = {
    ...settings('joints'),
    filename: source.name,
    auto: false,
    positions: [0.42, 0.66],
    jointEdits: [null, { angle: 22, y: 0.1, radius: 3.1 }],
  }
  last = await roundtrip({ id: 'flexi', name: 'Bisagra', p, source: await source.arrayBuffer() })
}
const bytes = new Uint8Array(await last.arrayBuffer())
bytes[bytes.length - 1] ^= 1
await assert.rejects(() => readProject(new Blob([bytes])))
await assert.rejects(() => readProject(last.slice(0, last.size - 1)))
await assert.rejects(() => readProject(new Blob(['unrelated data '.repeat(5)])))
for (const [id, p] of [
  ['__proto__', {}],
  ['nombre', { nfcDiametro: 500 }],
  ['nombre', { tinta: 'unknown' }],
  ['litofania', { imagen: 'https://example.test/img.jpg' }],
  ['flexi', { mode: 'joints', sample: 'unknown' }],
  ['flexi', { ...settings('buddy'), colors: ['empty', 'empty'] }],
  ['flexi', { ...settings('joints'), positions: [NaN] }],
  ['flexi', { ...settings('joints'), jointEdits: [{ y: 'hello' }] }],
  ['stl', { escala: 100 }],
])
  await assert.rejects(() => packProject({ id, p }))
console.log(
  `✓ Proyectos editables · ${Object.keys(models).length} generadores, 14 ejemplos de Flexis, 6 casos con malla STL/OBJ/3MF y 12 rechazos`,
)
