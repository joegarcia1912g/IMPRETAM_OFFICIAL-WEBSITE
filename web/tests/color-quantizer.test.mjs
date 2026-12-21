import assert from 'node:assert/strict'
import { quantize } from '../src/engines/color-quantizer/index.js'

const red = [255, 0, 0, 255]
const blue = [0, 0, 255, 255]
const yellow = [255, 255, 0, 255]
const transparent = [200, 1, 2, 0]
const pixels = (...values) => new Uint8ClampedArray(values.flat())

assert.deepEqual(quantize(pixels()), { palette: [], indices: new Uint8Array() })
assert.deepEqual(quantize(pixels(transparent, [20, 32, 43, 127])), {
  palette: [],
  indices: Uint8Array.of(255, 255),
})
assert.deepEqual(quantize(pixels(transparent, [20, 32, 43, 128], transparent), 4), {
  palette: ['#14202b'],
  indices: Uint8Array.of(255, 0, 255),
})
assert.deepEqual(quantize(pixels(red, red, red), 4), {
  palette: ['#ff0000'],
  indices: Uint8Array.of(0, 0, 0),
})
const data = pixels(blue, red, blue, transparent, red, blue, yellow)
const original = data.slice()
assert.deepEqual(quantize(data, 4), {
  palette: ['#0000ff', '#ff0000', '#ffff00'],
  indices: Uint8Array.of(0, 1, 0, 255, 1, 0, 2),
})
assert.deepEqual(data, original)
assert.deepEqual(quantize(pixels(red, blue, transparent), 1), {
  palette: ['#800080'],
  indices: Uint8Array.of(0, 0, 255),
})
// Ties and highly unbalanced populations must produce no empty bins.
const skew = pixels(...Array(1000).fill(red), blue)
assert.deepEqual(quantize(skew, 3).palette, ['#ff0000', '#0000ff'])
const ramp = pixels(...Array.from({ length: 256 }, (_, i) => [i, i, i, 255]))
for (let limit = 0; limit <= 5; limit++) {
  const result = quantize(ramp, limit)
  assert.deepEqual(result, quantize(ramp, limit))
  assert.equal(result.palette.length, Math.max(1, Math.min(limit, 4)))
  assert.equal(new Set(result.indices).size, result.palette.length)
  assert.ok(result.indices.every((index) => index < result.palette.length))
}
assert.deepEqual(quantize(ramp, 4).palette, ['#202020', '#606060', '#a0a0a0', '#e0e0e0'])
assert.throws(() => quantize(null), TypeError)
assert.throws(() => quantize(Uint8ClampedArray.of(1, 2, 3)), TypeError)
assert.throws(() => quantize(data, 1.5), TypeError)
console.log('✓ Paletas de 1 a 4 colores, transparencias, medianas y asignación estable')

// Edge antialiasing should not consume a color reserved for a major face.
const sign = pixels(
  ...Array(200).fill([71, 220, 193, 255]),
  ...Array(200).fill([242, 114, 102, 255]),
  ...Array(200).fill([255, 215, 114, 255]),
  ...Array(5).fill([174, 183, 143, 255]),
)
const reduced = quantize(sign, 3)
assert.equal(new Set([0, 200, 400].map((i) => reduced.indices[i])).size, 3)
