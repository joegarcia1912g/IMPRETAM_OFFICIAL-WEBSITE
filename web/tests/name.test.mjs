import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { Box3 } from 'three'
import { stl } from '../src/export/export.js'
import { nfcDefaults } from '../src/geometry/pocket.js'

const [bundle] = await build({
  configFile: false, logLevel: 'error',
  build: { write: false, target: 'es2022', lib: {
    entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)), formats: ['es'],
  } },
})
const { code } = bundle.output.find(f => f.isEntry)
const { textModels: { nombre } } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const defaults = { ...nfcDefaults, ...Object.fromEntries(nombre.fields.map(f => [f.key, f.value])) }
const { aro, simbolo, ...legacy } = defaults
const bytes = async model => Buffer.from(await stl(model).arrayBuffer())
assert.equal(aro, 'izquierda')
assert.equal(simbolo, 'ninguno')
assert.deepEqual(await bytes(nombre.build(defaults)), await bytes(nombre.build(legacy)))
const bounds = group => new Box3().setFromObject(group)
for (const nfc of [false, true]) {
  const plain = bounds(nombre.build({ ...defaults, nfc, aro: 'ninguno' }))
  for (const aro of ['izquierda','derecha','ninguno']) {
    for (const simbolo of ['ninguno','estrella','corazon']) {
      const group = nombre.build({ ...defaults, nfc, aro, simbolo })
      if (nfc) assert(group.userData.nfc.valid, group.userData.nfc.reason)
      const box = bounds(group)
      if (aro === 'izquierda') assert(box.min.x < plain.min.x - 5)
      if (aro === 'derecha') assert(box.max.x > plain.max.x + 5)
      const text = bounds(group.children.find(o => o.name === 'Texto'))
      if (simbolo !== 'ninguno') assert(text.max.x - text.min.x > plain.max.x - plain.min.x)
      const data = await bytes(group)
      const edges = new Map()
      for (let i=84; i<data.length; i+=50) {
        const q = [12,24,36].map(j => data.toString('hex', i+j, i+j+12))
        for (let k=0; k<3; k++) {
          const a=q[k], b=q[(k+1)%3]
          assert.notEqual(a,b)
          const edge = a<b ? a+b : b+a
          edges.set(edge, (edges.get(edge)||0)+1)
        }
      }
      assert([...edges.values()].every(v=>v===2), 'Arista abierta o repetida en '+aro+' '+simbolo)
    }
  }
}
console.log('Nombre · 18 combinaciones cerradas de aro, símbolo y NFC, compatibilidad de STL anterior')
