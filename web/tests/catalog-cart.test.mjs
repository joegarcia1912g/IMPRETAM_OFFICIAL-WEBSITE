import assert from 'node:assert/strict'
import { catalogLines, catalogRequest, catalogSummary } from '../src/catalog/cart-lines.js'
import { catalogSku, keychainNames } from '../src/catalog/catalog-keys.js'
import { loadParts, rolls } from '../src/catalog/products.js'

const codes = [
  ...rolls.map(roll => catalogSku(roll)),
  ...keychainNames.flatMap(name => ['pieza', 'stl'].map(kind => catalogSku({ name }, kind))),
  ...(await loadParts()).flatMap(p => p.options.length
    ? p.options.map(option => catalogSku(p, option)) : [catalogSku(p)]),
]
assert.equal(catalogLines(codes.map(sku => ({ sku, qty: 1 }))).length, codes.length)
assert.ok(codes.includes('FAH021'))
assert.ok(codes.includes('LLAVERO-LUMA-STL'))
assert.ok(codes.includes('LLAVERO-LUMA-PIEZA'))

const roll = { sku: 'PLA-ROJO', name: 'PLA Pro · Rojo', qty: 2 }
const file = { sku: 'LLAVERO-LUMA-STL', name: 'Luma · Archivo STL', digital: true, qty: 1 }
const part = { sku: 'FAH019', qty: 1 }
const forged = { ...roll, priceMXN: 1, wholesale: true, minimum: 1, total: 1 }
const rows = [forged, part, file, file, { ...roll, qty: 3 }]
const clean = catalogLines(rows)
assert.deepEqual(clean[0], { ...roll, qty: 5, digital: false })
assert.equal(clean.length, 3)
assert.equal(clean[2].qty, 1)
assert.deepEqual(catalogLines([null, {}, { ...roll, qty: 1.2 }, { ...roll, qty: 0 },
  { ...roll, sku: '<img>' }, { ...roll, qty: -2 }, { ...roll, qty: '10' }]), [])
assert.deepEqual(catalogLines('[]'), [])
assert.deepEqual(catalogRequest(rows), {
  version: 1, type: 'catalog-quote',
  lines: [{ sku: roll.sku, qty: 5 }, { sku: part.sku, qty: 1 }, { sku: file.sku, qty: 1 }],
})

// Synthetic prices only. The same stored lines are recalculated when access changes.
function lookup(sku, qty, member = true) {
  const retail = sku === part.sku ? null : 12.35
  const wholesale = member && qty >= 5 && retail !== null
  return { priceMXN: wholesale ? 9.99 : retail, wholesale, minimum: member ? 5 : null }
}
const merged = catalogSummary(rows, lookup)
assert.equal(merged.subtotal, 6230)
assert.equal(merged.unknown, 1)
assert.equal(merged.lines[0].offer.wholesale, true)
assert.equal(merged.lines[2].offer.wholesale, false)
const below = catalogSummary([{ ...roll, qty: 4 }, file], lookup)
assert.equal(below.lines[0].offer.wholesale, false)
assert.equal(below.subtotal, 6175)
const guest = catalogSummary(clean, (sku, qty) => lookup(sku, qty, false))
assert.equal(guest.subtotal, 7410)
assert.equal(guest.lines[0].offer.minimum, null)
assert.equal(catalogSummary([part], lookup).unknown, 1)
assert.deepEqual(catalogLines(merged.lines), clean)
console.log('✓ Carrito de catálogo, cantidades por SKU, mayoreo, STL y cotización sin precios persistidos')
