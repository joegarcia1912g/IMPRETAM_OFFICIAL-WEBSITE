import { whatsapp } from '../shared/contact.js'
import { $, $$, i, read, store, esc } from '../shared/common.js'
import { amount, cost } from '../shared/tariff.js'
import { session, api, items, save, catalogItems } from './session.js'
import { renderCatalogCart } from '../catalog/catalog-cart.js'
import { money, metric, payment, summary, mini, demo, notice, go, path, blank } from './shop-ui.js'
import { pay } from './orders.js'
import { quoteOnly, sendQuote } from './pages.js'
import { catalogCheckout } from './sales-checkout.js'

export function checkout(body, page, r, view, key) {
  const rows = items()
  const cart = page === 'carrito'
  if (!cart && !quoteOnly && (key === 'catalogo' || (!rows.length && catalogItems().length))) {
    if (catalogItems().length) return catalogCheckout(body)
    body.innerHTML = blank('Tu carrito de catálogo está vacío','Elige un producto de la tienda para continuar.')
    return
  }
  if (catalogItems().length) {
    if (cart) {
      body.innerHTML = '<section class="ccSection"></section>'
      renderCatalogCart($('.ccSection', body), view)
      if (!rows.length) return
      body.insertAdjacentHTML('beforeend', '<h2>Impresiones de tus modelos</h2><section class="ccPrints"></section>')
      body = $('.ccPrints', body)
    }
  }
  if (!rows.length) {
    body.innerHTML = blank(
      'Tu carrito está vacío',
      'Agrega productos de la tienda o personaliza una pieza para imprimir.',
    )
    return
  }
  let mode = read('entrega', 'recoger')
  const ticket = cart ? null : crypto.randomUUID()
  const methods = cart ? [] : ['mp', 'stripe'].filter((p) => !r.active || session.providers[p])
  const list = rows
    .map(
      (
        f,
        j,
      ) => `<div class="soCard soRow"><div class="soHead">${mini(f)}<div><b>${esc(f.name)}</b><small>${metric(f)}</small><small>${esc(f.mat)} · ${esc(f.color)}${f.nfc ? ' · Tag NFC' : ''}${quoteOnly ? '' : ' · ' + money(cost({ ...f, qty: 1 }, r)) + ' c/u'}</small></div></div>
 <div class="soCount">${cart ? `<div><button type="button" data-minus="${j}" aria-label="Restar una pieza" ${f.qty === 1 ? 'disabled' : ''}>${i('Minus', 16)}</button><b>${f.qty}</b><button type="button" data-more="${j}" aria-label="Sumar una pieza" ${f.qty >= 50 ? 'disabled' : ''}>${i('Plus', 16)}</button></div>` : `<span>${f.qty} ×</span>`}<strong>${quoteOnly ? 'Por cotizar' : money(cost(f, r))}</strong>${cart ? `<button type="button" data-remove="${j}" aria-label="Quitar del carrito">${i('Trash2', 17)}</button>` : ''}</div></div>`,
    )
    .join('')
  const shipping = `<div class="soTwo">${[
    ['recoger', 'Recoger en taller', 'Store'],
    ['envio', 'Envío a domicilio', 'Truck'],
  ]
    .map(
      ([v, text, ic]) =>
        `<label class="soOption"><input type="radio" name="mode" value="${v}" ${mode === v ? 'checked' : ''}>${i(ic, 18)} ${text}</label>`,
    )
    .join('')}</div>`
  body.innerHTML = `<form class="soForm soCheckout">
 <div>${
   cart
     ? list + path('tienda', 'Seguir comprando', 'Plus', 'textbutton')
     : `<div class="soCard"><h2>¿Quién recibe?</h2><div class="soTwo"><label>Nombre<input name="buyer" required autocomplete="name" maxlength="70" placeholder="Nombre completo"></label><label>Celular<input type="tel" name="phone" required inputmode="tel" maxlength="22" autocomplete="tel" placeholder="10 dígitos"></label></div>
 <h3>Entrega</h3>${shipping}
 <div id="address"><label>Código postal<input inputmode="numeric" name="cp" pattern="[0-9]{5}" maxlength="5" autocomplete="postal-code"></label><label>Dirección de entrega<textarea name="address" placeholder="Calle, número, colonia, ciudad y estado" autocomplete="street-address" maxlength="220"></textarea></label></div>
 <label>Indicaciones opcionales<textarea maxlength="300" name="note" placeholder="Detalles de entrega"></textarea></label>
 <h3>Forma de pago</h3><div class="soTwo">${methods.map((p, j) => `<label class="soOption"><input type="radio" name="provider" value="${p}" ${!j ? 'checked' : ''}>${i('CreditCard', 18)} ${payment(p)}</label>`).join('')}</div>
 <small>${r.active ? 'El pago se realiza en la página del proveedor que elijas.' : 'La prueba guarda tu elección sin abrir un cobro. Usa datos de ejemplo.'}</small>
 </div>`
 }</div>
 <aside class="soCard"><h2>${quoteOnly ? 'Solicitud de cotización' : 'Resumen del pedido'}</h2>
 ${cart ? shipping : list}
 <div id="grand"></div>
 ${quoteOnly ? `<p class="soFine">Precio, envío y plazo por confirmar con el taller. El carrito no guarda el archivo 3D ni registra un pedido. ${sendQuote}</p>` : r.active ? '' : demo()}
${cart ? '' : '<p class="soFine">Al confirmar, el servidor registra los datos del pedido y los vincula con los STL guardados. Podrás consultarlos en Mis pedidos.</p>'}
 <div class="soError" role="alert"></div>
 ${quoteOnly ? `<a id="quoteChat" class="btn" target="_blank" rel="noopener noreferrer">${i('MessageCircle', 17)} Cotizar por WhatsApp</a>` :
 `<button type="submit" class="btn">${cart ? 'Continuar al checkout' : r.active ? 'Continuar al pago' : 'Confirmar pedido de prueba'} ${i('ArrowRight', 17)}</button>`}
 ${cart ? '' : path('carrito', 'Volver al carrito', 'ArrowLeft', 'textbutton')}</aside></form>`
  const form = $('form', body)
  function update() {
    mode = form.elements.mode.value
    store('entrega', mode)
    if (!cart) {
      $('#address').hidden = mode !== 'envio'
      form.elements.cp.required = form.elements.address.required = mode === 'envio'
      form.elements.cp.disabled = form.elements.address.disabled = mode !== 'envio'
    }
    $('#grand').innerHTML = quoteOnly ? '' : summary(rows, mode, r)
    if (quoteOnly) {
      const lines = rows.map(f =>
        `${f.qty} × ${f.name} · ${metric(f)} · ${f.mat} · ${f.color}${f.nfc ? ' · NFC' : ''}`)
      const message = ['Hola, IMPRETAM. Quiero cotizar estas impresiones.', ...lines,
        mode === 'envio' ? 'Envío a domicilio.' : 'Recolección en el taller.',
        '¿Me confirman el total y el plazo de fabricación?'].join('\n')
      $('#quoteChat', body).href = whatsapp() + '?text=' + encodeURIComponent(message)
    }
  }
  for (const node of $$('input[name=mode]', body)) node.onchange = update
  update()
  for (const btn of $$('[data-more],[data-minus],[data-remove]', body))
    btn.onclick = () => {
      const { more, minus, remove } = btn.dataset
      if (remove !== undefined) rows.splice(+remove, 1)
      else rows[+(more ?? minus)].qty += more !== undefined ? 1 : -1
      save(rows)
      view()
    }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (quoteOnly) return
    if (cart) return go('checkout')
    if (form.inert) return
    const data = Object.fromEntries(new FormData(form))
    const p = {
      ...data,
      name: data.buyer,
      mode,
      ticket,
      test: !r.active,
      total: amount(rows, mode, r).total,
      lines: rows.map(({ id, mat, color, qty }) => ({ id, mat, color, qty })),
    }
    form.inert = true
    try {
      const result = await api('orders', p)
      if (JSON.stringify(rows) === JSON.stringify(items())) save([])
      go('pedido/' + result.id)
      if (result.state === 'pending') await pay(result.id)
    } catch (e) {
      notice(body, e)
    } finally {
      form.inert = false
    }
  }
}
