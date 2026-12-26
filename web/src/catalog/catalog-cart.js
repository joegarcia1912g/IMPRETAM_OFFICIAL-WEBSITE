import { whatsapp } from '../shared/contact.js'
import { $, $$, i, esc, download } from '../shared/common.js'
import { api, session, catalogItems, saveCatalog } from '../shop/session.js'
import { quoteOnly } from '../shop/pages.js'
import { productOffer } from './products.js'
import { catalogState, priceFor, stockError } from './catalog-pricing.js'
import { tierHint } from './cart-controls.js'
import { catalogRequest, catalogSummary } from './cart-lines.js'
import './catalogCart.css'

const money = cents => productOffer({ priceMXN: cents / 100 }).price

function rowMarkup({ sku, qty, name, digital }, index) {
  return `<article class="soCard soRow" data-catalog-row="${index}">
    <div class="ccName"><strong>${esc(name)}</strong><small>${esc(sku)} · <span data-unit></span></small>
      <small class="ccDiscount"></small></div>
    <div class="soCount">
      ${digital ? '<span>1 archivo</span>' : `<div>
        <button data-action="less" aria-label="Restar una unidad de ${esc(name)}" ${qty === 1 ? 'disabled' : ''}>${i('Minus',16)}</button>
        <input type="number" min="1" step="1" inputmode="numeric" required value="${qty}" aria-label="Cantidad de ${esc(name)}">
        <button data-action="more" aria-label="Sumar una unidad de ${esc(name)}">${i('Plus',16)}</button>
      </div>`}
      <strong data-total></strong>
      <button data-action="remove" aria-label="Quitar ${esc(name)} del carrito">${i('Trash2',17)}</button>
    </div>
  </article>`
}

function refreshPrices(root, items) {
  const { lines, subtotal, unknown } = catalogSummary(items, priceFor)
  for (const row of $$('[data-catalog-row]', root)) {
    const { sku, qty, offer, cents } = lines[Number(row.dataset.catalogRow)]
    $('[data-unit]', row).textContent = cents == null ? 'Precio por cotizar' : productOffer(offer).price + ' c/u'
    $('.ccDiscount', row).textContent = stockError(sku, qty) || tierHint(offer) + (offer.wholesale && cents != null
      ? ' · Ahorras ' + money(Math.round(offer.retailMXN * 100) * qty - cents)
      : '')
    $('[data-total]', row).textContent = cents == null ? 'Por cotizar' : money(cents)
    const less = $('[data-action="less"]', row)
    if (less) less.disabled = qty === 1
  }
  const message = [
    'Hola, IMPRETAM. Quiero cotizar estos productos.',
    ...lines.map(line => `${line.qty} × ${line.name} (${line.sku})`),
    '¿Me confirman disponibilidad, precio total y plazo de entrega?',
    lines.some(line => line.digital) ? '¿Qué condiciones de uso aplican a los archivos STL?' : '',
  ].filter(Boolean).join('\n')
  const showSubtotal = unknown < lines.length
  $('.ccQuote', root).href = whatsapp() + '?text=' + encodeURIComponent(message)
  $('.ccTotals', root).innerHTML = `
    ${showSubtotal ? `<p class="ccSubtotal">${unknown ? 'Subtotal parcial' : 'Subtotal'} <strong>${money(subtotal)}</strong></p>` : ''}
    ${unknown ? `<p>${unknown === 1 ? '1 producto pendiente de cotizar' : unknown + ' productos pendientes de cotizar'}.</p>` : ''}`
}

export function renderCatalogCart(root, view) {
  // Saved selections can predate a rename or a rollback of the static package.
  const lines = catalogItems().map(line => {
    const item = catalogState()?.items.get(line.sku)
    if (!item) return line
    const name = [item.name, item.variant].filter(Boolean).join(' · ')
    return { ...line, name }
  })
  root.innerHTML = `<h2>Productos del catálogo</h2>
    <div class="soCheckout ccCart">
      <div>${lines.map(rowMarkup).join('')}
        <a class="textbutton" href="#tienda">${i('Plus',16)} Seguir comprando</a>
      </div>
      <aside class="soCard">
        <h3>Resumen del catálogo</h3>
        <div class="ccTotals" aria-live="polite"></div>
        ${session && !quoteOnly ? `<a class="btn" href="#checkout/catalogo">Revisar pedido y cupón ${i('ArrowRight',17)}</a>` : ''}
        <small>El taller confirma precio, disponibilidad y entrega por WhatsApp. No se realiza ningún cobro.</small>
        <a class="${session && !quoteOnly ? 'linebtn' : 'btn'} ccQuote" target="_blank" rel="noopener noreferrer">${i('MessageCircle',17)} Cotizar catálogo por WhatsApp</a>
        <button class="textbutton" data-export>${i('Download',16)} Descargar lista JSON</button>
      </aside>
    </div>
    <p class="soError" role="alert"></p>`
  refreshPrices(root, lines)
  $('[data-export]', root).onclick = () => download(
    new Blob([JSON.stringify(catalogRequest(lines), null, 2)], { type: 'application/json' }),
    'impretam-carrito.json',
  )
  for (const row of $$('[data-catalog-row]', root)) {
    const line = lines[Number(row.dataset.catalogRow)]
    function change(qty, action) {
      try {
        if (!Number.isSafeInteger(qty) || qty < 1) throw Error('Usa una cantidad entera de al menos 1.')
        if (action === 'remove') {
          const remaining = catalogItems().filter(item => item.sku !== line.sku)
          saveCatalog(remaining)
          if (!remaining.length && session && !quoteOnly) api('sales/clear',{}).catch(() => {})
          return view()
        }
        const shortage = stockError(line.sku,qty)
        if (qty > line.qty && shortage) throw Error(shortage)
        const next = catalogItems()
        const current = next.find(item => item.sku === line.sku)
        if (!current) return view()
        current.qty = qty
        saveCatalog(next)
        if (next.length !== lines.length ||
          next.some((item, n) => item.sku !== lines[n].sku || (item.sku !== line.sku && item.qty !== lines[n].qty)))
          return view()
        if (action) input.value = qty
        line.qty = qty
        $('.soError', root).textContent = ''
        refreshPrices(root, lines)
      } catch (error) {
        $('.soError', root).textContent = error.message
        if (input) input.value = line.qty
      }
    }
    const input = $('input', row)
    if (input) {
      input.oninput = () => { if (input.validity.valid) change(input.valueAsNumber) }
      input.onchange = () => { if (!input.validity.valid) change(input.valueAsNumber) }
    }
    for (const button of $$('[data-action]', row)) {
      const action = button.dataset.action
      button.onclick = () => change(line.qty + (action === 'more' ? 1 : action === 'less' ? -1 : 0), action)
    }
  }
}
