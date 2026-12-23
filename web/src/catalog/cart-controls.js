import { toast } from '../shared/common.js'
import { catalogItems, saveCatalog } from '../shop/session.js'
import { productOffer } from './products.js'
import { priceFor, stockError } from './catalog-pricing.js'

export function tierHint({ wholesale, minimum, wholesaleMXN }) {
  if (wholesale) return 'Mayoreo aplicado'
  if (!minimum || !wholesaleMXN) return ''
  return 'Mayoreo desde ' + minimum + ' piezas · ' + productOffer({ priceMXN: wholesaleMXN }).price + ' c/u'
}

export function catalogPrice(sku, quantity = 1) {
  const offer = priceFor(sku, quantity)
  return {
    price: productOffer(offer).price || 'Precio por cotizar',
    hint: tierHint(offer),
  }
}

export function quantityAfterAdd(sku, qty) {
  return (catalogItems().find(line => line.sku === sku)?.qty || 0) + qty
}

export function addCatalogItem(line, dialog) {
  try {
    const rows = catalogItems()
    const previous = rows.find(row => row.sku === line.sku)
    if (!Number.isSafeInteger((previous?.qty || 0) + line.qty) || line.qty < 1)
      throw Error('Indica una cantidad entera válida.')
    const unavailable = stockError(line.sku,line.digital ? 1 : (previous?.qty || 0) + line.qty)
    if (unavailable) throw Error(unavailable)
    saveCatalog([...rows, line])
    dialog?.close()
    toast(previous && line.digital ? 'Este STL ya está en el carrito' : 'Agregado al carrito')
  } catch (error) {
    if (dialog) dialog.querySelector('[data-cart-error]').textContent = error.message
    else toast(error.message)
  }
}
