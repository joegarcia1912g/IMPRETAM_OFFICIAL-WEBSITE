// Cross-check the shipped files independently of the live editor.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { unzipSync, strFromU8 } from 'fflate'
import Module from 'manifold-3d'
import { read3MF } from '../src/flex/import-3mf.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const M = await Module()
M.setup()
const solid = (vertProperties, triVerts) =>
  new M.Manifold(new M.Mesh({ numProp: 3, vertProperties, triVerts }))
const close = (a, b, epsilon = 0.001) => assert.ok(Math.abs(a - b) < epsilon, a + ' vs ' + b)
const read = async (name) => {
  const buf = await readFile(new URL('../../examples/studio/' + name, import.meta.url))
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
}
for (const [id, expected, count] of [
  ['anfora', [88, 88, 145], 1],
  ['infinito', [83, 41, 20], 2],
  ['imagen', [61, 39, 2.8], 4],
  ['vector', [85, 61 + 2 / 3, 2.8], 4],
]) {
  const stl = await read(id + '.stl'),
    mf = await read(id + '.3mf')
  const metrics = analyzeSTL(stl)
  const files = unzipSync(new Uint8Array(mf))
  const config = strFromU8(files['Metadata/model_settings.config'])
  const xml = strFromU8(files['3D/3dmodel.model'])
  assert.ok(xml.includes('unit="millimeter"'))
  assert.equal(
    new Set([...xml.matchAll(/displaycolor="(#[0-9A-F]{6})"/g)].map((m) => m[1])).size,
    count,
  )
  for (let i = 1; i <= count; i++) assert.ok(config.includes('key="extruder" value="' + i + '"'))
  const parts = read3MF(mf, solid)
  try {
    assert.equal(parts.length, count)
    assert.ok(parts.every((p) => p.status() === 'NoError' && p.volume() > 0))
    const boxes = parts.map((p) => p.boundingBox())
    for (const [i, dimension] of expected.entries()) {
      close(metrics.size[i], dimension)
      const lo = Math.min(...boxes.map((b) => b.min[i])),
        hi = Math.max(...boxes.map((b) => b.max[i]))
      close(hi - lo, dimension)
      if (i === 2) close(lo, 0)
    }
    close(
      parts.reduce((v, p) => v + p.volume() / 1000, 0),
      metrics.volume,
    )
    if (id === 'infinito') close(parts[0].minGap(parts[1], 1), 0.2)
    if (count === 4) {
      close(boxes[0].max[2], 2)
      for (let i = 1; i < count; i++) {
        close(boxes[i].min[2], 2)
        close(boxes[i].max[2], 2.8)
        for (let j = i + 1; j < count; j++) assert.ok(parts[i].minGap(parts[j], 1) > 0.098)
      }
    }
    console.log('✓', id, metrics.volume.toFixed(3) + ' cm³', count, 'filamentos')
  } finally {
    parts.forEach((p) => p.delete())
  }
}
