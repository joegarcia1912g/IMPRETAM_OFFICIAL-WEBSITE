import { readFileSync } from 'node:fs'
import { rolls, loadParts, partPhoto } from '../web/src/catalog/products.js'
import { catalogSku, keychainNames } from '../web/src/catalog/catalog-keys.js'
import { expect } from './responses.js'
import { specialPrices, wholesaleStatus } from './wholesale.mjs'

const published = JSON.parse(readFileSync(new URL('../precios.json', import.meta.url), 'utf8'))
const empty = { retailMXN: null, wholesaleMXN: null, minimum: null }
let inventory

async function products() {
  if (inventory) return inventory
  const rows = rolls.map(p => ({ sku: catalogSku(p), name: p.name, category: p.category, basePhoto: p.file, spec: p.spec, info: p.info }))
  for (const name of keychainNames)
    for (const kind of ['pieza', 'stl'])
      rows.push({
        sku: catalogSku({ name }, kind),
        name: 'Llavero ' + name + (kind === 'stl' ? ' · Archivo STL' : ' · Impreso'),
        category: 'creaciones',
        digital: kind === 'stl',
        basePhoto: name + '.webp',
      })
  for (const part of await loadParts()) {
    for (const option of part.options.length ? part.options : [null])
      rows.push({
        sku: catalogSku(part, option),
        name: part.name + (option ? ' · ' + option.label : ''),
        category: 'repuestos',
        spec: part.spec,
        info: part.info,
        basePhoto: partPhoto(part, option),
      })
  }
  inventory = rows
  return rows
}

function amount(n) {
  return Number.isFinite(n) && n > 0 && n <= 9999999.99 && Math.round(n * 100) / 100 === n
}

export async function priceSheet(db) {
  const [previous, categories, items] = await Promise.all([
    db.prepare("SELECT config FROM settings WHERE key='catalog-v1'").first('config'),
    db.prepare('SELECT * FROM product_categories ORDER BY position,label').all(),
    db.prepare('SELECT sku,category,details,stock,low_stock,cost_cents,asset_id FROM product_items').all(),
  ])
  const { revision, rows } = previous ? JSON.parse(previous) : { revision: 0, rows: {} }
  const merged = new Map((await products()).map(p => [p.sku, { ...p, builtin: true }]))
  for (const item of items.results) {
    const base = merged.get(item.sku)
    const details = JSON.parse(item.details)
    // Price-only changes must not replace the original gallery, variant
    // picker or compatibility filters with a generic product card.
    const edited = !base || details.name!==base.name || item.category!==base.category ||
      item.stock!==null || details.state!=='active' || !!(details.featured || details.free ||
        details.photos?.length || details.family || details.variant) ||
      (details.info||'')!==(base.info||'') || (details.spec||'')!==(base.spec||'')
    merged.set(item.sku, {
      ...base, ...details, sku: item.sku, category: item.category,
      stock: item.stock, lowStock: item.low_stock, assetId: item.asset_id, edited,
      costMXN: item.cost_cents === null ? null : item.cost_cents / 100,
    })
  }
  const visible = new Set(categories.results.filter(c => c.visible).map(c => c.id))
  const prices = Array.from(merged.values(), p => ({
    stock: null, lowStock: 0, costMXN: null, state: 'active', digital: false,
    ...p, ...empty,
    retailMXN: amount(published[p.sku]) ? published[p.sku] : null, ...rows[p.sku],
    visible: visible.has(p.category) && p.state !== 'hidden',
  }))
  return { revision, products: prices, categories: categories.results }
}

export function eligibleSkus(sheet) {
  return new Set(sheet.products.filter(p => p.visible !== false && p.wholesaleMXN != null && !p.digital && !p.sku.endsWith('-STL')).map(p => p.sku))
}

export function publicProduct(p) {
  const { sku, name, category, digital, state, stock, info, spec, variant, family, featured, photos, free, builtin } = p
  const base = p.basePhoto?.startsWith('https://') ? p.basePhoto : p.basePhoto ? '/api/product-photo/'+p.basePhoto : null
  return { sku, name, category, digital, state, stock, info, spec, variant, family, featured,
    free: !!(digital && free && p.assetId), builtin: !!builtin,
    photos: photos?.length ? photos.map(id => '/api/product-photo/' + id) : base ? [base] : [] }
}

export async function catalogView(db, account) {
  const sheet = await priceSheet(db)
  const membership = await wholesaleStatus(db, account, eligibleSkus(sheet))
  const specials = membership.approved ? await specialPrices(db,account) : null
  const prices = sheet.products.filter(p => p.visible && p.retailMXN != null && !p.free).map(p => {
    const row = { sku: p.sku, retailMXN: p.retailMXN }
    if (membership.approved && p.wholesaleMXN != null)
      Object.assign(row, { wholesaleMXN: Math.min(p.wholesaleMXN,specials.get(p.sku) ?? Infinity), minimum: p.minimum })
    return row
  })
  const modified = new Set(sheet.products.filter(p=>p.sku.startsWith('LLAVERO-') && p.builtin && (p.edited||!p.visible))
    .map(p=>p.sku.replace(/-(PIEZA|STL)$/,'')))
  return { prices, membership,
    categories: sheet.categories.filter(c => c.visible).map(({id,label}) => ({ id, label })),
    items: sheet.products.filter(p => p.visible && (p.edited || modified.has(p.sku.replace(/-(PIEZA|STL)$/,'')))).map(publicProduct),
    hidden: sheet.products.filter(p => p.builtin && !p.visible).map(p => p.sku) }
}

export function publicPrices(sheet) {
  return Object.fromEntries(sheet.products.filter(p => p.visible !== false && !p.free && p.retailMXN != null).map(p => [p.sku, p.retailMXN]))
}

export function validatePrices({sku, retailMXN, wholesaleMXN, minimum, digital, free}) {
  expect(retailMXN === null || amount(retailMXN), 'Revisa el precio público de ' + sku)
  expect(!free || retailMXN == null, 'Un archivo gratuito no puede tener precio.')
  expect((wholesaleMXN === null && minimum === null) ||
    (amount(wholesaleMXN) && wholesaleMXN < retailMXN &&
      Number.isInteger(minimum) && minimum >= 1 && minimum <= 9999 &&
      (!(digital || sku.endsWith('-STL')) || minimum === 1)),
    'Revisa el precio y mínimo de mayoreo de ' + sku + '. Para archivos digitales el mínimo es 1.')
}

// The legacy price panel and the inventory editor share one revision. A stale
// writer fails the NOT NULL guard and rolls back every other statement too.
export function priceCommand(db, revision, products) {
  const rows = Object.fromEntries(products.map(({ sku, retailMXN, wholesaleMXN, minimum }) =>
    [sku, { retailMXN, wholesaleMXN, minimum }]))
  return db.prepare(`INSERT INTO settings(key,config) VALUES ('catalog-v1',?)
    ON CONFLICT(key) DO UPDATE SET config=CASE WHEN json_extract(settings.config,'$.revision')=?
      THEN excluded.config ELSE NULL END`).bind(JSON.stringify({ revision: revision + 1, rows }), revision)
}

export async function updatePrices(db, { revision, changes }) {
  const sheet = await priceSheet(db)
  const stale = 'La lista cambió. Recarga el panel antes de volver a guardar.'
  expect(revision === sheet.revision, stale, 409)
  expect(Array.isArray(changes) && changes.length > 0 && changes.length <= sheet.products.length)
  const bySku = new Map(sheet.products.map(p => [p.sku, p]))
  const seen = new Set()
  for (const row of changes) {
    const { sku, retailMXN, wholesaleMXN, minimum } = row || {}
    expect(bySku.has(sku) && !seen.has(sku), 'Código desconocido o duplicado.')
    seen.add(sku)
    Object.assign(bySku.get(sku), { retailMXN, wholesaleMXN, minimum })
    validatePrices(bySku.get(sku))
  }
  try { await priceCommand(db, revision, sheet.products).run() }
  catch (e) { if (e.message.includes('settings.config')) expect(false, stale, 409); throw e }
  return { revision: revision + 1 }
}
