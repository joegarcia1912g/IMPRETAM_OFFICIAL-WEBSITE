export { catalogSku } from './catalog-keys.js'

let rates = new Map()
let membership = null
let version = 0
let catalog = null
export const catalogState = () => catalog
export const originalSku = sku => !catalog || (!catalog.hidden.has(sku) && !catalog.items.has(sku))

export function stockError(sku,qty) {
  if (catalog?.hidden.has(sku)) return 'Este producto ya no está publicado.'
  const item = catalog?.items.get(sku)
  if (!item || item.state === 'preorder') return ''
  if (item.free) return 'Este archivo es gratuito. Descárgalo directamente desde la tienda.'
  if (item.state === 'soldout' || item.stock === 0) return 'Agotado'
  if (item.stock != null && qty > item.stock) return 'Existencias disponibles: ' + item.stock
  return ''
}

export function currentMembership() {
  return membership
}

export function priceFor(sku, qty = 1) {
  const item = rates.get(sku)
  const retailMXN = item?.retailMXN ?? null
  const minimum = membership?.approved && membership.expiresAt > Date.now() ? item?.minimum ?? null : null
  const wholesale = minimum != null && qty >= minimum && item.wholesaleMXN > 0
  const wholesaleMXN = minimum == null ? null : item.wholesaleMXN
  return { priceMXN: wholesale ? wholesaleMXN : retailMXN, wholesale, minimum, retailMXN, wholesaleMXN }
}

export async function loadCatalogPrices() {
  const stamp = ++version
  rates = new Map()
  membership = null
  const published = import.meta.env?.MODE === 'production'
  try {
    const response = await fetch(published ? './precios.json' : '/api/catalog', {
      cache: 'no-store',
      headers: published ? {} : { 'X-Impretam': '1' },
      signal: AbortSignal.timeout(4500),
    })
    if (!response.ok) return
    const data = await response.json()
    if (stamp !== version) return
    if (published) {
      for (const [sku, amount] of Object.entries(data)) {
        if (Number.isFinite(amount) && amount > 0) rates.set(sku, { retailMXN: amount })
      }
    } else {
      rates = new Map(data.prices.map(row => [row.sku, row]))
      membership = data.membership
      catalog = { categories:data.categories, hidden:new Set(data.hidden || []),
        items:new Map((data.items || []).map(p => [p.sku,p])) }
    }
  } catch {
    // Without a current price list the customer can still request a quote.
  }
}
