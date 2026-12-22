import { readFileSync } from 'node:fs'
import { rolls, loadParts } from '../web/src/catalog/products.js'
import { catalogSku, keychainNames } from '../web/src/catalog/catalog-keys.js'
import { expect } from './responses.js'
import { wholesaleStatus } from './wholesale.mjs'

const published = JSON.parse(readFileSync(new URL('../precios.json', import.meta.url), 'utf8'))
const empty = { retailMXN: null, wholesaleMXN: null, minimum: null }
let inventory

async function products() {
  if (inventory) return inventory
  const rows = rolls.map(p => ({ sku: catalogSku(p), name: p.name, category: p.category }))
  for (const name of keychainNames)
    for (const kind of ['pieza', 'stl'])
      rows.push({
        sku: catalogSku({ name }, kind),
        name: 'Llavero ' + name + (kind === 'stl' ? ' · Archivo STL' : ' · Impreso'),
        category: 'creaciones',
      })
  for (const part of await loadParts()) {
    for (const option of part.options.length ? part.options : [null])
      rows.push({
        sku: catalogSku(part, option),
        name: part.name + (option ? ' · ' + option.label : ''),
        category: 'repuestos',
      })
  }
  inventory = rows
  return rows
}

function amount(n) {
  return Number.isFinite(n) && n > 0 && n <= 9999999.99 && Math.round(n * 100) / 100 === n
}

export async function priceSheet(db) {
  const previous = await db.prepare("SELECT config FROM settings WHERE key='catalog-v1'").first('config')
  const { revision, rows } = previous ? JSON.parse(previous) : { revision: 0, rows: {} }
  const prices = (await products()).map(p => ({
    ...p, ...empty,
    retailMXN: amount(published[p.sku]) ? published[p.sku] : null,
    ...rows[p.sku],
  }))
  return { revision, products: prices }
}

export function eligibleSkus(sheet) {
  return new Set(sheet.products.filter(p => p.wholesaleMXN != null && !p.sku.endsWith('-STL')).map(p => p.sku))
}

export async function catalogView(db, account) {
  const sheet = await priceSheet(db)
  const membership = await wholesaleStatus(db, account, eligibleSkus(sheet))
  const prices = sheet.products.filter(p => p.retailMXN != null).map(p => {
    const row = { sku: p.sku, retailMXN: p.retailMXN }
    if (membership.approved && p.wholesaleMXN != null)
      Object.assign(row, { wholesaleMXN: p.wholesaleMXN, minimum: p.minimum })
    return row
  })
  return { prices, membership }
}

export function publicPrices(sheet) {
  return Object.fromEntries(sheet.products.filter(p => p.retailMXN != null).map(p => [p.sku, p.retailMXN]))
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
    expect(retailMXN === null || amount(retailMXN), 'Revisa el precio público de ' + sku)
    expect(
      (wholesaleMXN === null && minimum === null) ||
        (amount(wholesaleMXN) && wholesaleMXN < retailMXN &&
          Number.isInteger(minimum) && minimum >= 1 && minimum <= 9999 &&
          (!sku.endsWith('-STL') || minimum === 1)),
      'Revisa el precio y mínimo de mayoreo de ' + sku + '. Para archivos STL el mínimo es 1.',
    )
    Object.assign(bySku.get(sku), { retailMXN, wholesaleMXN, minimum })
  }
  const rows = Object.fromEntries(sheet.products.map(({ sku, retailMXN, wholesaleMXN, minimum }) =>
    [sku, { retailMXN, wholesaleMXN, minimum }]))
  const result = await db.prepare(
    `INSERT INTO settings(key,config) VALUES ('catalog-v1',?)
     ON CONFLICT(key) DO UPDATE SET config=excluded.config WHERE json_extract(settings.config,'$.revision')=?`,
  ).bind(JSON.stringify({revision: revision + 1, rows}), revision).run()
  expect(result.meta.changes === 1, stale, 409)
  return { revision: revision + 1 }
}
