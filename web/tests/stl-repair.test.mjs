import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh, SphereGeometry, TetrahedronGeometry } from 'three'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { stl } from '../src/export/export.js'
import { inspectSTL } from '../src/tools/stl-analysis.js'
import { repairSTL } from '../src/tools/stl-repair.js'
import { estimatePrint, layerMidpoint, slicer } from '../src/tools/stl-layers.js'

const box = new Mesh(new BoxGeometry(10, 20, 30).translate(-5, 6, -130))
const bytes = await stl(box).arrayBuffer()
const report = inspectSTL(bytes).info
const record = (n, source = bytes) => new Uint8Array(source, 84 + 50 * n, 50).slice()
const rows = Array.from({ length: 12 }, (_, i) => record(i))
function binary(records) {
  const output = new Uint8Array(84 + records.length * 50)
  new DataView(output.buffer).setUint32(80, records.length, true)
  records.forEach((row, i) => output.set(row, 84 + i * 50))
  return output.buffer
}
function reverse(row) {
  const copy = row.slice()
  copy.set(row.subarray(24, 36), 12)
  copy.set(row.subarray(12, 24), 24)
  return copy
}
function check(source, change, count = 1) {
  const before = source.slice(0)
  const result = repairSTL(source)
  assert.deepEqual(source, before)
  assert.notEqual(result.binary, source)
  assert.deepEqual(inspectSTL(result.binary).info, report)
  assert.deepEqual(result.info, report)
  if (change) assert.equal(result.changes[change], count)
  assert.throws(() => repairSTL(result.binary), /ya pasa/)
}

check(binary(rows.map(reverse)), 'reversed', 12)
check(binary([reverse(rows[0]), ...rows.slice(1)]), 'reversed')
check(binary([...rows, reverse(rows[3])]), 'duplicates')
check(binary(rows.slice(0, -1)), 'patched')
const flat = record(0)
flat.copyWithin(12, 24, 36)
check(binary([...rows, flat]), 'degenerate')
const nanNormal = bytes.slice(0)
new DataView(nanNormal).setFloat32(84, NaN, true)
check(nanNormal)
const ascii = new STLExporter().parse(box)
const missing = new TextEncoder().encode(ascii.replace(/facet[^]*?endfacet/, '')).buffer
check(missing, 'patched')

// Poles and the longitudinal seam of a curved surface have roundoff noise.
const sphere = await stl(new Mesh(new SphereGeometry(18, 64, 32))).arrayBuffer()
const reference = inspectSTL(sphere).info
new Uint8Array(sphere, 84, 50).set(reverse(record(0, sphere)))
const curved = repairSTL(sphere)
assert.ok(curved.changes.welded > 0)
assert.equal(curved.changes.reversed, 1)
assert.ok(Math.abs(curved.info.volume - reference.volume) < 1e-8)

// Interior shells must keep their opposite winding and preserve cavity volume.
const inner = await stl(new Mesh(new BoxGeometry(2, 2, 2).translate(-5, 6, -130))).arrayBuffer()
const innerRows = rows.map((_, k) => record(k, inner))
const hollow = repairSTL(binary([...rows.map(reverse), ...innerRows]))
assert.equal(hollow.info.volume, 5.992)
assert.equal(hollow.info.inverted, false)

assert.throws(() => repairSTL(bytes), /ya pasa/)
assert.throws(() => repairSTL(bytes.slice(0, -1)), /incompleto/)
assert.throws(() => repairSTL(binary(rows.slice(0, -2))), /bordes abiertos/)
const tetra = await stl(new Mesh(new TetrahedronGeometry(10))).arrayBuffer()
assert.throws(() => repairSTL(binary([0, 1, 2].map(n => record(n, tetra)))), /bordes abiertos/)
const extra = record(0)
new DataView(extra.buffer).setFloat32(36, 222, true)
assert.throws(() => repairSTL(binary([...rows, extra])), /Más de dos/)
const stray = new Uint8Array(50)
assert.throws(() => repairSTL(binary([...rows, stray])), /ambigua/)
const nonFinite = bytes.slice(0)
new DataView(nonFinite).setFloat32(96, Infinity, true)
assert.throws(() => repairSTL(nonFinite), /coordenadas/)

const section = slicer(bytes)
const segments = section(15)
assert.equal(segments.length, 8 * 4)
let perimeter = 0
for (let i = 0; i < segments.length; i += 4) {
  const [x, y, u, v] = segments.subarray(i, i + 4)
  assert.ok(x >= 0 && x <= 10 && y >= 0 && y <= 20)
  perimeter += Math.hypot(u - x, v - y)
}
assert.equal(perimeter, 60)
assert.equal(section(30).length, 0)
const stacked = new Group().add(box, new Mesh(new BoxGeometry(10, 20, 30).translate(-5, 6, -80)))
const gap = slicer(await stl(stacked).arrayBuffer())
assert.ok(gap(1).length && gap(51).length)
assert.equal(gap(40).length, 0)
const settings = { height: 0.2, infill: 100, speed: 60, density: 1.24 }
const full = estimatePrint(report, settings)
assert.equal(full.layers, 150)
assert.equal(full.grams, 7.44)
assert.equal(full.minutes, 21)
assert.ok(Math.abs(full.meters - 6 / (Math.PI * 0.875 ** 2)) < 1e-8)
const thin = estimatePrint(report, { ...settings, height: 0.1 })
assert.equal(thin.layers, 300)
assert.ok(thin.minutes > full.minutes)
assert.equal(estimatePrint(report, { ...settings, speed: 500 }).minutes, 9)
const sparse = estimatePrint(report, { ...settings, infill: 20 })
assert.ok(sparse.grams > full.grams * 0.2 && sparse.grams < full.grams)
assert.equal(layerMidpoint(0.2, 1, 30), 0.1)
assert.equal(layerMidpoint(0.2, 151, 30.05), 30.025)
assert.throws(() => layerMidpoint(0.2, 0, 30))
assert.throws(() => layerMidpoint(0.2, 151, 30))
for (const invalid of [{ height: 0 }, { density: NaN }, { speed: Infinity }, { infill: 101 }])
  assert.throws(() => estimatePrint(report, { ...settings, ...invalid }))
assert.throws(() => estimatePrint({ ...report, problem: 'abierto' }, settings))

// Exercise the message interface used by the preview and the repaired copy.
let reply
globalThis.self = { postMessage(data) { reply = data } }
await import('../src/tools/stl-check-worker.js')
globalThis.self.onmessage({ data: { action: 'inspect', source: missing } })
assert.ok(reply.info.problem)
globalThis.self.onmessage({ data: { action: 'repair' } })
assert.deepEqual(reply.info, report)
assert.ok(reply.binary instanceof Blob)
assert.deepEqual(inspectSTL(await reply.binary.arrayBuffer()).info, report)
globalThis.self.onmessage({ data: { action: 'slice', ticket: 7, z: 15 } })
assert.equal(reply.ticket, 7)
assert.equal(reply.edges.length, 32)
delete globalThis.self
console.log('✓ STL · copia, orientación, huecos planos, rechazos, cavidades, capas y perfil de extrusión')
