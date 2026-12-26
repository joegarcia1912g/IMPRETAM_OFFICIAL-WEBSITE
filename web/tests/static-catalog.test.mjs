import assert from 'node:assert/strict'
import test from 'node:test'
import { parseStaticCatalog, parseStaticPrices } from '../src/catalog/static-catalog.js'

const photo = './catalogo-fotos/' + 'a3'.repeat(32) + '.webp'
const cdn = 'https://cdn.shopify.com/s/files/1/0815/5378/5137/files/'
const original = 'demo:v2.A_1'
const category = { id: 'prueba-1', label: 'Pruebas' }
const item = {
  sku: 'DEMO-2',
  category: category.id,
  name: 'Edición < 10 mm'.padEnd(120, 'ñ'),
  digital: false,
  builtin: false,
  state: 'active',
  stock: 3,
  photos: [photo],
}
const data = { version: 1, categories: [category], originalSkus: [original], items: [item] }

test('el modo integrado conserva el mapa anterior de precios y no crea un catálogo vacío', () => {
  const builtin = { version: 1, mode: 'builtin' }
  assert.equal(parseStaticCatalog(builtin), null)
  assert.deepEqual(parseStaticPrices({ 'DEMO-1': 8 }, null).get('DEMO-1'), { retailMXN: 8 })
  assert.throws(() => parseStaticCatalog({ ...builtin, items: [] }), TypeError)
})

test('conserva texto, fotos, variantes y SKU originales para el buscador y la ficha', () => {
  const variant = {
    ...item,
    sku: 'DEMO-3',
    family: 'Familia ficticia',
    variant: 'Azul',
    info: 'Texto & "comillas"',
    spec: '10 mm',
    featured: true,
    state: 'preorder',
    stock: null,
    builtin: true,
    photos: [],
  }
  assert.deepEqual(parseStaticCatalog({ ...data, items: [item, variant] }), {
    categories: [category],
    originalSkus: [original],
    items: [item, variant],
  })
})

test('rechaza campos privados, categorías inválidas y códigos repetidos o ambiguos', () => {
  for (const fields of [
    { version: 2 },
    { membership: {} },
    { categories: [{ ...category, internal: true }] },
    { categories: [category, category] },
    { categories: [{ ...category, id: '../ruta' }] },
    { categories: [] },
    { originalSkus: [original, original] },
    { originalSkus: [item.sku] },
    { originalSkus: ['A/B'] },
    { items: [item, item] },
  ]) {
    assert.throws(() => parseStaticCatalog({ ...data, ...fields }), TypeError)
  }
  for (const fields of [
    { sku: '' },
    { sku: 'A B' },
    { costMXN: 10 },
    { wholesaleMXN: 8 },
    { free: true },
    { name: 'x'.repeat(121) },
    { info: { client: 'ejemplo' } },
    { digital: 'false' },
    { featured: 1 },
    { stock: -1 },
    { stock: 1.5 },
    { state: 'hidden' },
  ]) {
    assert.throws(() => parseStaticCatalog({ ...data, items: [{ ...item, ...fields }] }), TypeError)
  }
})

test('solo acepta fotos de la carpeta pública, incluso para una ficha original', () => {
  for (const src of [
    '/api/product-photo/foto',
    photo.replace('./', '/'),
    photo.replace('a3', 'A3'),
    photo + '?key=ejemplo',
    'https://example.org/foto.webp',
    cdn + 'ejemplo.jpg?v=123&width=384',
    cdn + '../foto.jpg',
    cdn + '%2e%2e/foto.jpg',
    cdn + 'foto.jpg?key=ejemplo',
  ]) {
    const invalid = { ...item, builtin: true, photos: [src] }
    assert.throws(() => parseStaticCatalog({ ...data, items: [invalid] }), TypeError)
  }
  const custom = { ...item, photos: [cdn + 'ejemplo.jpg?v=123&width=384'] }
  assert.throws(() => parseStaticCatalog({ ...data, items: [custom] }), TypeError)
})

test('solo aplica importes públicos válidos a códigos publicados', () => {
  const prices = { [original]: 12.5, 'DEMO-2': 20, 'RETIRADO-1': 30 }
  assert.deepEqual(
    [...parseStaticPrices(prices, parseStaticCatalog(data))],
    [
      [original, { retailMXN: 12.5 }],
      ['DEMO-2', { retailMXN: 20 }],
    ],
  )
  for (const amount of [null, '1', false, -1, 0, 0.001, Infinity, { wholesaleMXN: 7 }]) {
    assert.equal(parseStaticPrices({ 'DEMO-2': amount }, null).size, 0)
  }
  assert.throws(() => parseStaticPrices([], null), TypeError)
})
