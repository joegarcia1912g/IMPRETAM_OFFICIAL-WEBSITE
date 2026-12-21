import assert from 'node:assert/strict'
import { readArtwork, readPixels } from '../src/engines/svg-to-3d/input.js'

const pair = new Uint8ClampedArray([255, 27, 0, 0, 30, 12, 200, 255])
const encoded = '2:1:' + btoa(String.fromCharCode(...pair))
assert.deepEqual(readPixels(encoded), { width: 2, height: 1, rgba: pair })
const full = '192:192:' + btoa('\0'.repeat(192 * 192 * 4))
assert.equal(readPixels(full).rgba.length, 192 * 192 * 4)
for (const value of [
  undefined,
  5,
  '',
  '2:1:',
  '0:0:',
  '002:1://///w==',
  '1:1://///w',
  '1:1://///x==',
  '1:1:!!!!====',
  '2:2:' + encoded.split(':')[2],
  '193:1:' + btoa('\0'.repeat(193 * 4)),
  full + 'A',
])
  assert.throws(() => readPixels(value), /proyecto/)

// Confirm the byte limit is enforced before even requesting the file contents.
for (const svg of [true, false]) {
  const size = svg ? 1000001 : 12000001
  await assert.rejects(
    readArtwork(
      {
        size,
        arrayBuffer() {
          assert.fail('Archivo leído')
        },
      },
      svg,
    ),
    /MB/,
  )
}
const png = new Uint8Array(33)
png.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82])
const header = new DataView(png.buffer)
header.setUint32(16, 8193)
header.setUint32(20, 1)
await assert.rejects(readArtwork(new Blob([png]), false), /8192/)
header.setUint32(16, 5000)
header.setUint32(20, 5000)
await assert.rejects(readArtwork(new Blob([png]), false), /16 megapíxeles/)
const jpg = new Uint8Array(24)
jpg.set([255, 216, 255, 192, 0, 17, 8, 0x20, 1, 0, 1])
await assert.rejects(readArtwork(new Blob([jpg]), false), /8192/)
await assert.rejects(
  readArtwork(new Blob(['<svg width="2" height="2"></svg>'], { type: 'image/png' }), false),
  /PNG/,
)
await assert.rejects(readArtwork(new Blob(['<!DOCTYPE svg><svg/>']), true), /SVG/)
console.log('✓ Entradas de imagen · RGBA, límites de bytes, PNG/JPEG y formatos no válidos')
