import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import Module from 'manifold-3d'
import { mf, stl } from '../src/export/export.js'
import { loadBodies } from '../src/flex/import-model.js'
import { analyzeSTL } from '../src/shared/print-rate.js'
import { nfcDefaults } from '../src/geometry/pocket.js'

const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false, target: 'es2022',
    lib: { entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)), formats: ['es'] },
  },
})
const code = bundle[0].output.find((f) => f.type === 'chunk' && f.isEntry).code
const { textModels: { placa } } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const defaults = Object.fromEntries(placa.fields.map((f) => [f.key, f.value]))
assert.deepEqual([defaults.plantilla, defaults.aro, defaults.orificio, defaults.ancho,
  defaults.espesor, defaults.relieve], ['mexico', 'izquierda', 4.5, 70, 2.4, 0.8])
const M = await Module()
M.setup()

// Count distinct vertices on each potential eyelet's lower rim. A slot has a
// different centre and profile. It must never masquerade as the round hole.
function checkRim(group, p) {
  const base = group.children[0].geometry.attributes.position
  const r = p.orificio / 2
  const y = p.ancho * 0.28 - Math.max(5.8, p.ancho * 0.084, r + 2.9)
  for (const side of [-1, 1]) {
    const x = side * p.ancho * 0.364
    const arc = new Set()
    for (let i = 0; i < base.count; i++) {
      if (base.getZ(i) !== 0) continue
      const dx = base.getX(i) - x, dy = base.getY(i) - y
      if (Math.abs(Math.hypot(dx, dy) - r) < 0.001) arc.add([dx, dy].join(','))
    }
    assert.equal(arc.size >= 40, p.aro === (side < 0 ? 'izquierda' : 'derecha'))
  }
}

let cases = 0
for (const plantilla of ['mexico', 'clasica', 'minimal']) {
  for (const aro of ['izquierda', 'derecha', 'ninguno']) {
    for (const [ancho, orificio, nfcTipo] of [[50, 7, 'interno'], [70, 4.5], [120, 3, 'adhesivo']]) {
      const p = { ...defaults, ...nfcDefaults, plantilla, aro, ancho, orificio, nfc: !!nfcTipo, nfcTipo }
      const group = placa.build(p)
      if (p.nfc) assert(group.userData.nfc.valid, group.userData.nfc.reason)
      checkRim(group, p)
      const { size, volume } = analyzeSTL(await stl(group).arrayBuffer())
      assert(size.every((x, i) => Math.abs(x - [ancho, ancho * 0.56, 3.2][i]) < 0.001))
      const bodies = loadBodies(M, await mf(group).arrayBuffer(), 'placa.3mf')
      assert.equal(bodies.length, 1)
      assert(Math.abs(bodies[0].volume() / 1000 - volume) < volume * 2e-6)
      bodies[0].delete()
      cases++
    }
  }
}
console.log('✓ Placas ·', cases, 'casos · orificios, NFC, medidas y volumen STL/3MF')
