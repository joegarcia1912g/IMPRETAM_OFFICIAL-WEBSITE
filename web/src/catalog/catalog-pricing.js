import { parseStaticCatalog, parseStaticPrices } from './static-catalog.js'

export { catalogSku } from './catalog-keys.js'

let rates = new Map()
let membership = null
let version = 0
let catalog = null
export const catalogState = () => catalog
export const originalSku = sku => !catalog || (catalog.originals
  ? catalog.originals.has(sku)
  : !catalog.hidden.has(sku) && !catalog.items.has(sku))

export function stockError(sku,qty) {
  const item = catalog?.items.get(sku)
  if (!item && !originalSku(sku)) return 'Este producto ya no está publicado.'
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

function indexCatalog(data) {
  return {
    categories: data.categories,
    hidden: new Set(data.hidden || []),
    originals: data.originalSkus ? new Set(data.originalSkus) : null,
    items: new Map((data.items || []).map(p => [p.sku, p])),
  }
}

async function publicFile(path) {
  const response = await fetch(path, { cache: 'no-store', signal: AbortSignal.timeout(4500) })
  if (!response.ok) throw Error('Archivo de catálogo no disponible.')
  return response.json()
}

// Only the public JSON pair is shared. Entering the store or cart still revalidates.
let pending
let freshUntil = 0
export function loadCatalogPrices({ reuse = false } = {}) {
  if (import.meta.env?.MODE !== 'production') return loadServerCatalog()
  if (pending) return pending
  if (reuse && Date.now() < freshUntil) return Promise.resolve()
  freshUntil = 0
  pending = loadPublicCatalog().finally(() => { pending = null })
  return pending
}

async function loadPublicCatalog() {
  rates = new Map()
  try {
    const [data, prices] = await Promise.all([
      publicFile('./catalogo.json').then(parseStaticCatalog),
      publicFile('./precios.json').catch(() => null),
    ])
    if (data?.items.some(p => p.builtin && !p.photos.length)) {
      const { restoreOriginalPhotos } = await import('./static-photos.js')
      await restoreOriginalPhotos(data.items)
    }
    catalog = data && indexCatalog(data)
    if (prices && typeof prices === 'object' && !Array.isArray(prices)) {
      rates = parseStaticPrices(prices, data)
      freshUntil = Date.now() + 30_000
    }
  } catch {
    // Never restore hidden products when the visibility file is missing or damaged.
    catalog = { ...indexCatalog({ categories: [], originalSkus: [] }), unavailable: true }
  }
}

async function loadServerCatalog() {
  const stamp = ++version
  rates = new Map()
  membership = null
  try {
    const response = await fetch('/api/catalog', {
      cache: 'no-store',
      headers: { 'X-Impretam': '1' },
      signal: AbortSignal.timeout(4500),
    })
    if (!response.ok) return
    const data = await response.json()
    if (stamp !== version) return
    rates = new Map(data.prices.map(row => [row.sku, row]))
    membership = data.membership
    catalog = indexCatalog(data)
  } catch {
    // Without a current price list the customer can still request a quote.
  }
}
