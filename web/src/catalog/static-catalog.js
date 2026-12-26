const optionalText = { info: 1800, spec: 220, variant: 100, family: 90 }
const itemKeys = [
  'sku',
  'name',
  'category',
  'digital',
  'state',
  'stock',
  'builtin',
  'photos',
  'featured',
  ...Object.keys(optionalText),
]

function check(valid) {
  if (!valid) throw new TypeError('El catálogo público no tiene el formato esperado.')
}

function checkObject(value, keys) {
  check(value && typeof value === 'object' && !Array.isArray(value))
  if (keys) check(Object.keys(value).every((key) => keys.includes(key)))
}

function validSku(sku) {
  return typeof sku === 'string' && /^[a-z0-9._:-]{1,100}$/i.test(sku)
}

function checkItem(item, categories) {
  checkObject(item, itemKeys)
  check(categories.has(item.category))
  check(typeof item.name === 'string' && item.name.trim() && item.name.length <= 120)
  for (const [key, max] of Object.entries(optionalText)) {
    if (Object.hasOwn(item, key)) check(typeof item[key] === 'string' && item[key].length <= max)
  }
  check(['active', 'soldout', 'preorder'].includes(item.state))
  check(typeof item.digital === 'boolean' && typeof item.builtin === 'boolean')
  if (Object.hasOwn(item, 'featured')) check(typeof item.featured === 'boolean')
  const { stock, photos } = item
  check(
    stock === null ||
      (!item.digital && Number.isSafeInteger(stock) && stock >= 0 && stock <= 10_000_000),
  )
  check(Array.isArray(photos) && photos.length <= 8)
  for (const src of photos)
    check(typeof src === 'string' && /^\.\/catalogo-fotos\/[a-f0-9]{64}\.webp$/.test(src))
}

export function parseStaticCatalog(data) {
  check(data?.version === 1)
  if (data.mode === 'builtin') {
    checkObject(data, ['version', 'mode'])
    return null
  }
  checkObject(data, ['version', 'categories', 'originalSkus', 'items'])
  const { categories, originalSkus, items } = data
  check(Array.isArray(categories) && Array.isArray(originalSkus) && Array.isArray(items))
  const ids = new Set()
  for (const category of categories) {
    checkObject(category, ['id', 'label'])
    const { id, label } = category
    check(typeof id === 'string' && /^[a-z][a-z0-9-]{0,49}$/.test(id))
    check(!ids.has(id) && id !== 'todo' && id !== 'impresiones')
    check(typeof label === 'string' && label.trim() && label.length <= 48)
    ids.add(id)
  }
  const seen = new Set()
  function register(sku) {
    check(validSku(sku) && !seen.has(sku))
    seen.add(sku)
  }
  for (const sku of originalSkus) register(sku)
  for (const item of items) {
    checkItem(item, ids)
    register(item.sku)
  }
  return { categories, originalSkus, items }
}

export function parseStaticPrices(prices, catalog) {
  checkObject(prices)
  const visible = catalog && new Set([...catalog.originalSkus, ...catalog.items.map((p) => p.sku)])
  const rates = new Map()
  for (const [sku, retailMXN] of Object.entries(prices)) {
    if (!validSku(sku) || (visible && !visible.has(sku))) continue
    if (!Number.isFinite(retailMXN) || retailMXN <= 0 || retailMXN > 9_999_999.99) continue
    if (Math.round(retailMXN * 100) / 100 === retailMXN) rates.set(sku, { retailMXN })
  }
  return rates
}
