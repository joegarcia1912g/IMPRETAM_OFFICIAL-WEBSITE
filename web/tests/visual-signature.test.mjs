import assert from 'node:assert/strict'
import parts from '../src/catalog/bambu-parts.js'
import signatures from '../src/catalog/part-signatures.js'
import { distance, signature } from '../src/catalog/visual-signature.js'

// Silueta en L para probar escala, traslación, ángulos no rectos y fondo.
function sample({ scale = 1, angle = 0, dx = 0, color = [30, 63, 190], bg = 255,
  alpha = 255, disk = false, width = 96, height = 96 } = {}) {
  const data = new Uint8ClampedArray(width * height * 4)
  const sin = Math.sin(angle), cos = Math.cos(angle)
  for (let p = 0; p < width * height; p++) {
    const x = p % width + 0.5 - width / 2 - dx
    const y = Math.floor(p / width) + 0.5 - height / 2
    const u = (x * cos - y * sin) / scale
    const v = (x * sin + y * cos) / scale
    const inside = disk ? u * u + v * v < 625
      : Math.abs(u) < 20 && Math.abs(v) < 30 && (u < -9 || v > 18)
    data.set(inside ? [...color, 255] : [bg, bg, bg, alpha], p * 4)
  }
  return signature(data, width, height)
}

const base = sample()
const rotated = sample({ angle: 0.32, scale: 0.75, dx: -9, bg: 248 })
const differentShape = sample({ disk: true })
const differentColor = sample({ color: [197, 48, 33] })
assert.match(base, /^[A-Za-z0-9+/]{96}$/)
assert.equal(distance(base, base), 0)
assert.equal(sample({ bg: 0, alpha: 0 }), base)
assert.equal(sample({ dx: 4, width: 120 }), base)
assert.ok(distance(base, sample({ angle: Math.PI / 2 })) < 0.01)
assert.ok(distance(base, rotated) < 0.075)
assert.ok(Math.abs(distance(base, rotated) - distance(rotated, base)) < 1e-12)
assert.ok(distance(base, differentShape) > 0.15)
assert.ok(distance(base, differentColor) > 0.12)
assert.ok(sample({ color: [241, 240, 238] })) // Tubo tenue sobre blanco.

assert.equal(signature(new Uint8ClampedArray(96 * 96 * 4), 96, 96), '')
assert.equal(signature(new Uint8ClampedArray(96 * 96 * 4).fill(255), 96, 96), '')
assert.equal(signature([], 96, 96), '')
assert.equal(signature([], 0, 0), '')
for (const invalid of ['', undefined, '!'.repeat(96), 'A'.repeat(96)]) {
  assert.equal(distance(base, invalid), Infinity)
}

const photos = new Map()
const codes = []
for (const part of parts) {
  for (const option of part.options || [part]) {
    const photo = option.photo || part.photo
    const value = signatures[option.sku]
    codes.push(option.sku)
    assert.match(value, /^[A-Za-z0-9+/]{96}$/, option.sku)
    assert.equal(distance(value, value), 0, option.sku)
    if (photos.has(photo)) assert.equal(value, photos.get(photo), option.sku)
    photos.set(photo, value)
  }
}
assert.deepEqual(Object.keys(signatures).sort(), codes.sort())
assert.ok(new Set(Object.values(signatures)).size > photos.size * 0.9)
console.log('Búsqueda visual local verificada para', codes.length, 'códigos')
