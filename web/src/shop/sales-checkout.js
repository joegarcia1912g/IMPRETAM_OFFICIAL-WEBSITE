import { $, esc, i, toast } from '../shared/common.js'
import { api, session, catalogItems, saveCatalog } from './session.js'
import { go, money, notice, path } from './shop-ui.js'
import { catalogTotals } from './sales-orders.js'

export function catalogCheckout(body) {
  const lines = catalogItems()
  const items = lines.map(({ sku, qty }) => ({ sku, qty }))
  const customer = session.customer
  const addresses = customer?.addresses || []
  const ticket = crypto.randomUUID()
  body.innerHTML = `<form class="soForm soCheckout ccOrder">
    <section class="soCard">
      <h2>Datos para tu pedido</h2>
      ${
        addresses.length
          ? `<label>Dirección guardada<select name="saved">
        ${addresses.map((a, j) => `<option value="${j}">${esc(a.label)} · ${esc(a.cp)}</option>`).join('')}
        <option value="">Otra dirección</option></select></label>`
          : ''
      }
      <div class="soTwo"><label>Nombre<input name="buyer" required autocomplete="name" maxlength="70"></label>
        <label>Celular<input type="tel" name="phone" required autocomplete="tel" maxlength="22" placeholder="10 dígitos"></label></div>
      <div data-delivery>
        <h3>Entrega</h3><div class="soTwo">
          <label class="soOption"><input type="radio" name="mode" value="recoger" checked>${i('Store', 17)} En taller</label>
          <label class="soOption"><input type="radio" name="mode" value="envio">${i('Truck', 17)} A domicilio</label>
        </div>
        <div id="address" hidden><label>Código postal<input name="cp" pattern="[0-9]{5}" inputmode="numeric" maxlength="5" autocomplete="postal-code"></label>
          <label>Dirección<textarea name="address" maxlength="220" minlength="8" autocomplete="street-address" placeholder="Calle, número, colonia, ciudad y estado"></textarea></label>
        </div>
      </div>
      <label>Indicaciones opcionales<textarea name="note" maxlength="300"></textarea></label>
    </section>
    <aside class="soCard"><h2>Pedido de catálogo</h2>
      <div data-lines></div>
      <label>Cupón (opcional)<span class="ccCoupon">
        <input type="text" name="coupon" maxlength="32" autocomplete="off" placeholder="Código">
        <button type="button" class="linebtn" data-apply>Aplicar</button></span></label>
      <div data-totals aria-live="polite"></div>
      <p class="soFine">Al confirmar, el taller recibe tus datos y reserva las piezas. Acuerda el pago con el taller. Aquí no se realiza ningún cobro.</p>
      <div class="soError" role="alert"></div>
      <button type="submit" class="btn" disabled>Registrar pedido ${i('ArrowRight', 17)}</button>
      ${path('carrito', 'Volver al carrito', 'ArrowLeft', 'textbutton')}
    </aside></form>`
  const form = $('form', body)
  const fields = form.elements
  const apply = $('[data-apply]', form)
  const submit = $('button[type=submit]', form)
  const totals = $('[data-totals]', form)
  const error = $('.soError', form)
  let quote,
    revision = 0
  function populate() {
    const address = addresses[fields.saved?.value]
    fields.buyer.value = address?.name || customer?.name || ''
    fields.phone.value = address?.phone || customer?.phone || ''
    fields.cp.value = address?.cp || ''
    fields.address.value = address?.address || ''
  }
  populate()
  if (fields.saved) fields.saved.onchange = populate
  function resetQuote() {
    revision++
    quote = null
    submit.disabled = true
    apply.disabled = false
    apply.textContent = 'Aplicar'
    totals.textContent = ''
    error.textContent = ''
  }
  async function refresh() {
    resetQuote()
    const version = revision
    const ship = fields.mode.value === 'envio'
    $('#address', form).hidden = !ship
    fields.cp.required = fields.address.required = ship
    fields.cp.disabled = fields.address.disabled = !ship
    apply.disabled = true
    totals.textContent = 'Comprobando precios y disponibilidad…'
    try {
      const next = await api('sales/quote', {
        items,
        mode: fields.mode.value,
        coupon: fields.coupon.value.trim(),
        draft: true,
      })
      if (version !== revision) return
      quote = next
      $('[data-delivery]', form).hidden = quote.mode === 'digital'
      if (quote.mode === 'digital') {
        fields.cp.required = fields.address.required = false
        fields.cp.disabled = fields.address.disabled = true
      }
      $('[data-lines]', form).innerHTML = quote.items
        .map(
          (line) => `<div class="soRow"><div>
        <b>${line.qty} × ${esc(line.name)}</b><small>${money(line.unitCents)} c/u</small></div>
        <strong>${money(line.qty * line.unitCents)}</strong></div>`,
        )
        .join('')
      totals.innerHTML = catalogTotals(quote)
      fields.coupon.value = quote.coupon || ''
      apply.textContent = quote.coupon ? 'Quitar' : 'Aplicar'
      submit.disabled = false
    } catch (e) {
      if (version !== revision) return
      totals.textContent = ''
      notice(body, e)
    } finally {
      if (version === revision) apply.disabled = false
    }
  }
  for (const option of fields.mode) option.onchange = refresh
  fields.coupon.oninput = () => {
    resetQuote()
    if (!fields.coupon.value.trim()) refresh()
    else totals.textContent = 'Aplica el código o bórralo para continuar.'
  }
  fields.coupon.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      refresh()
    }
  }
  apply.onclick = () => {
    if (quote?.coupon) fields.coupon.value = ''
    refresh()
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (!quote || form.inert) return
    const sameCart = () => JSON.stringify(lines) === JSON.stringify(catalogItems())
    if (!sameCart()) {
      error.textContent = 'Tu carrito cambió. Vuelve al carrito para revisarlo.'
      return
    }
    form.inert = true
    try {
      const { id } = await api('sales/create', {
        items,
        ticket,
        total: quote.total,
        mode: quote.mode,
        coupon: quote.coupon,
        name: fields.buyer.value,
        phone: fields.phone.value,
        cp: fields.cp.value,
        address: fields.address.value,
        note: fields.note.value,
      })
      try {
        if (sameCart()) saveCatalog([])
      } catch {
        toast('Pedido registrado. No se pudo vaciar el carrito.')
      }
      go('pedido/venta-' + id)
    } catch (e) {
      notice(body, e)
    } finally {
      form.inert = false
    }
  }
  refresh()
}
