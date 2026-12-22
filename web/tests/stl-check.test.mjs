import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh } from 'three'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { inspectSTL, bedFit, maxBytes, maxTriangles } from '../src/tools/stl-analysis.js'
import { analyzeSTL } from '../src/shared/print-rate.js'
import { stl } from '../src/export/export.js'

const mesh = new Mesh(new BoxGeometry(10, 20, 30))
const box = await stl(mesh).arrayBuffer()
const ascii = new STLExporter().parse(mesh)
const encode = (value) => new TextEncoder().encode(value).buffer
const report = inspectSTL(box).info
assert.equal(report.format, 'Binario')
assert.equal(report.volume, 6)
assert.equal(report.area, 22)
assert.equal(report.triangles, 12)
assert.deepEqual(report.size, [10, 20, 30])
assert.equal(report.contact, 200)
assert.equal(report.overhang, 0)
assert.equal(report.inverted, false)
assert.equal(report.problem, undefined)

const text = inspectSTL(encode(ascii))
assert.deepEqual(text.info, { ...report, format: 'ASCII' })
assert.deepEqual(inspectSTL(text.binary).info, report)
const misleading = box.slice()
new Uint8Array(misleading).set(new TextEncoder().encode('solid binary'))
assert.deepEqual(inspectSTL(misleading).info, report)

const truncated = box.slice(0, -50)
new DataView(truncated).setUint32(80, 11, true)
const broken = inspectSTL(truncated).info
assert.match(broken.problem, /abiertos/)
assert.deepEqual(broken.size, [10, 20, 30])
assert.throws(() => inspectSTL(box.slice(0, -1)))
assert.throws(() => inspectSTL(encode(ascii.replace('endfacet', ''))))
assert.throws(() => inspectSTL(encode('solid\nendsolid\n')))
const nonFinite = box.slice()
new DataView(nonFinite).setFloat32(96, NaN, true)
assert.throws(() => inspectSTL(nonFinite), /coordenadas/)
assert.equal(maxTriangles, 3000000)
assert.equal(maxBytes, 160000000)
assert.throws(() => inspectSTL({ byteLength: maxBytes + 1 }), /160 MB/)
assert.throws(() => inspectSTL(new ArrayBuffer(32000001)), /32 MB/)
const many = new ArrayBuffer(84 + 50 * 600001)
new DataView(many).setUint32(80, 600001, true)
assert.match(inspectSTL(many).info.problem, /sin área/)
assert.throws(() => analyzeSTL(many), /600 000/)

const reversed = box.slice()
const view = new DataView(reversed)
for (let offset = 96; offset < reversed.byteLength; offset += 50) {
  for (let axis = 0; axis < 12; axis += 4) {
    const p = offset + axis
    const a = view.getFloat32(p, true)
    view.setFloat32(p, view.getFloat32(p + 12, true), true)
    view.setFloat32(p + 12, a, true)
  }
}
const inverted = inspectSTL(reversed).info
assert.equal(inverted.inverted, true)
assert.equal(inverted.overhang, 0)

const group = new Group()
group.add(mesh, new Mesh(new BoxGeometry(10, 20, 30).translate(20, 0, 50)))
assert.equal(inspectSTL(await stl(group).arrayBuffer()).info.overhang, 200)
assert.deepEqual(bedFit(report.size, [10, 20, 30]), { current: true, rotated: false })
assert.deepEqual(bedFit(report.size, [20, 10, 30]), { current: false, rotated: true })
assert.deepEqual(bedFit(report.size, [30, 30, 15]), { current: false, rotated: false })
assert.throws(() => bedFit(report.size, [0, 22, 30]))
console.log(
  '✓ Revisor STL · binario y ASCII, geometría, límites, orientación y espacio de impresión',
)
