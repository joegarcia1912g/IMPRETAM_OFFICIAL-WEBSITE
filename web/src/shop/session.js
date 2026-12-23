import { $, read, store } from '../shared/common.js'
import { quoteOnly } from './pages.js'
import { catalogLines } from '../catalog/cart-lines.js'
import { loadCatalogPrices } from '../catalog/catalog-pricing.js'

export let session
let connecting
export async function api(path, payload, binary = false, meta) {
  if (location.protocol === 'file:')
    throw Error('Abre la tienda en línea para gestionar archivos y pedidos.')
  const file = payload instanceof Blob
  const r = await fetch('/api/' + path, {
    headers: {
      'X-Impretam': '1',
      ...(meta ? { 'X-Model': meta.toString() } : {}),
      'Content-Type': file ? 'application/octet-stream' : 'application/json',
    },
    method: payload ? 'POST' : 'GET',
    body: payload ? (file ? payload : JSON.stringify(payload)) : undefined,
  })
  if (binary && r.ok) return r.blob()
  if (!r.headers.get('content-type')?.includes('application/json'))
    throw Error('La tienda requiere la versión en línea de IMPRETAM.')
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'No pudimos completar la solicitud.')
  return data
}
export function getSession(refresh = false) {
  if (connecting) return connecting
  if (refresh || !session)
    connecting = api('shop')
      .then((r) => {
        session = r
        updateCart()
        return r
      })
      .finally(() => (connecting = null))
  return connecting || Promise.resolve(session)
}
export function initShop() {
  const restoreCart = () => {
    updateCart()
    if (quoteOnly || session || location.protocol === 'file:') return
    try {
      if (
        Object.keys(localStorage).some(
          (key) =>
            key.startsWith('forma.carrito.') &&
            key !== 'forma.' + catalogBucket &&
            localStorage.getItem(key) !== '[]',
        )
      )
        getSession().catch(() => {})
    } catch {
      // Storage may be disabled. Opening checkout will request a session.
    }
  }
  restoreCart()
  window.addEventListener('storage', (event) => {
    if (!quoteOnly && event.key === 'forma.account-change') {
      // Refresh private screens after a sign-in or logout in another tab,
      // but never discard unsaved edits in a running design tool.
      if (
        /^#(?:cuenta|archivos|pedidos?|carrito|checkout|mayoreo|tienda)(?:\/|$)/.test(location.hash)
      )
        return location.reload()
      session = undefined
      updateCart()
      loadCatalogPrices()
    }
    if (!event.key || event.key.startsWith('forma.carrito.')) restoreCart()
  })
}
const bucket = () => 'carrito.' + (quoteOnly ? 'publico' : session.account)
export const items = () => (quoteOnly || session ? read(bucket(), []) : [])
const catalogBucket = 'carrito.catalogo'
export const catalogItems = () => catalogLines(read(catalogBucket, []))
export function saveCatalog(rows) {
  if (!store(catalogBucket, catalogLines(rows)))
    throw Error('Activa el almacenamiento del navegador para usar el carrito.')
  updateCart()
}
const count = () => [...items(), ...catalogItems()].reduce((n, x) => n + x.qty, 0)
export function save(rows) {
  if (!store(bucket(), rows))
    throw Error('Habilita el almacenamiento en tu navegador para usar el carrito.')
  updateCart()
}
export function updateCart() {
  const badge = $('.cartLink b')
  if (!badge) return
  const quantity = count()
  badge.hidden = !quantity
  badge.textContent = quantity > 99 ? '99+' : String(quantity)
}
export async function saveRates(values) {
  session = await api('shop', values)
}

export async function fileOf(f) {
  return new File(
    [await api('files/' + f.id, null, true)],
    f.name.replace(/\.(stl|3mf|obj)$/i, '') + '.stl',
    { type: 'model/stl' },
  )
}
