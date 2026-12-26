import assert from 'node:assert/strict'
import './static-catalog.test.mjs'
import { readFileSync, readdirSync } from 'node:fs'
import {
  loadParts,
  findPart,
  normalizeProduct,
  quoteLink,
  partPhoto,
  productOffer,
  showcase,
  rolls,
} from '../src/catalog/products.js'
import { photoType, modelSearchLinks } from '../src/catalog/visual-photo.js'
import models from '../src/catalog/model-signatures.js'

const parts = await loadParts()
assert.deepEqual(productOffer(rolls[0]), { price: '', delivery: '' })
assert.deepEqual(productOffer({ priceMXN: 200, deliveryTime: '3 días' }, { priceMXN: 125 }), {
  price: '$125 MXN',
  delivery: '3 días',
})
const featured = showcase([...rolls, ...parts])
assert.equal(featured.title, 'Productos destacados')
assert.equal(new Set(featured.products).size, 4)
const ranked = showcase([{ unitsSold: 3 }, { unitsSold: 0 }, { unitsSold: 9 }])
assert.equal(ranked.title, 'Más vendidos')
assert.deepEqual(ranked.products.map(p => p.unitsSold), [9, 3])
assert.equal(await loadParts(), parts)
const ids = new Set()
for (const part of parts) {
  assert.ok(part.name && part.info.length > 25 && part.family)
  assert.ok(part.models.length || part.family === 'Kits para proyectos')
  assert.doesNotMatch(part.info, /[<>]/)
  for (const ref of part.options.length ? part.options : [part]) {
    assert.ok(!ids.has(ref.sku), ref.sku)
    ids.add(ref.sku)
    const quote = new URL(quoteLink(part, ref))
    assert.equal(quote.hostname, 'wa.me')
    assert.ok(quote.searchParams.get('text').includes(ref.sku))
    if (ref.label) assert.ok(quote.searchParams.get('text').includes(ref.label))
    assert.match(partPhoto(part, ref), /^(https:\/\/cdn\.shopify\.com\/|[\w-]+\.webp$)/)
  }
}
const find = (q) => parts.filter((p) => findPart(p, normalizeProduct(q).split(/\s+/)) >= 0)
assert.ok(find('pla').every((p) => /\bpla\b/.test(p.base)))
for (const sku of ids) assert.equal(find(sku).length, 1, sku)
const a1 = find('FAH021')[0]
assert.equal(findPart(a1, ['fah021']), 2)
assert.ok(find('0,8mm a1mini').includes(a1))
assert.ok(!find('0.4mm inoxidable').includes(find('FAH059')[0]))
assert.equal(new Set(parts.map((p) => p.family)).size, 21)
assert.equal(ids.size, 546)
assert.equal(parts.length, 529)
// Each SKU, including each variant, must have its own approved local asset.
const photos = readdirSync(new URL('../src/assets/tienda/', import.meta.url))
const names = photos.map((name) => name.replace(/\.(webp|jpg|png)$/, ''))
assert.equal(names.length, new Set(names).size)
assert.deepEqual(new Set(names), new Set([...ids, ...rolls.map((roll) => roll.file.slice(0, -4).toUpperCase())]))
assert.equal(models.length, 64)
for (const m of models) {
  assert.match(m.signature, /^[A-Za-z0-9+/]{96}$/)
  if (m.id)
    assert.ok(
      readFileSync(new URL('../src/assets/tools/' + m.id + '.webp', import.meta.url)).length,
    )
  else {
    assert.ok(m.title && m.author && m.term)
    assert.equal(new URL(m.url).origin, 'https://www.instructables.com')
    assert.equal(new URL(m.img).origin, 'https://content.instructables.com')
  }
}
const photo = readFileSync(new URL('../src/assets/tools/anfora.webp', import.meta.url))
assert.equal(photoType(Uint8Array.from(photo).buffer), 'image/webp')
assert.throws(() => photoType(new ArrayBuffer(8)))
assert.throws(() => photoType(new TextEncoder().encode('<html>no es una imagen</html>').buffer))
const query = 'vaso 3D & café'
assert.equal(new URL(modelSearchLinks(query).maker).searchParams.get('keyword'), query)
console.log('✓ Repuestos, consultas por código, variantes y referencias visuales')
