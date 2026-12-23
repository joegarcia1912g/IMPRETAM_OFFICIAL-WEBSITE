import { whatsapp } from '../shared/contact.js'
import { $, $$, download, esc, i } from '../shared/common.js'
import { api } from './session.js'
import { folio, money, notice, path } from './shop-ui.js'

const states = {
  pending: 'Por confirmar',
  paid: 'Pago confirmado',
  ready: 'Listo para entregar',
  sent: 'En camino',
  done: 'Entregado',
  cancelled: 'Cancelado',
  refunded: 'Devuelto',
}
const date = (n) => new Date(n).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

export function catalogTotals(order) {
  return `<div class="soTotals">
    <p>Productos <b>${money(order.subtotal)}</b></p>
    <p>${order.mode === 'envio' ? 'Envío a domicilio' : order.mode === 'digital' ? 'Descarga digital' : 'Recoger en taller'}
      <b>${order.ship ? money(order.ship) : 'Sin costo'}</b></p>
    ${order.discount ? `<p>Cupón ${esc(order.coupon)} <b>−${money(order.discount)}</b></p>` : ''}
    <p>Total MXN <strong>${money(order.total)}</strong></p>
  </div>`
}

export async function salesHistory(body, prints) {
  let sales
  try {
    sales = await api('sales')
  } catch {
    body.insertAdjacentHTML(
      'afterbegin',
      '<p class="soError">No se pudo consultar el historial del catálogo. Actualiza la página para volver a intentarlo.</p>',
    )
    return
  }
  if (!sales.length) return
  if (!prints.length) body.replaceChildren()
  const links = (orders) =>
    orders
      .map(
        (o) => `<a class="soCard soFile" href="#pedido/venta-${o.id}">
      ${i('Package', 26)}<div><b>${folio(o)} · ${esc(o.name)}</b>
      <small>${date(o.created)} · ${states[o.state]}${o.origin === 'whatsapp' ? ' · WhatsApp' : ''}</small></div>
      <strong>${money(o.total)}</strong>${i('ChevronRight', 17)}</a>`,
      )
      .join('')
  body.insertAdjacentHTML(
    'afterbegin',
    `<section class="ccHistory"><h2>Compras del catálogo</h2>
    ${links(sales)}
    ${sales.length === 100 ? '<button class="textbutton" type="button" data-previous>Ver compras anteriores</button>' : ''}
    </section>${prints.length ? '<h2>Pedidos de impresión</h2>' : ''}`,
  )
  const previous = $('[data-previous]', body)
  let offset = sales.length
  if (previous)
    previous.onclick = async () => {
      previous.disabled = true
      try {
        const more = await api('sales?offset=' + offset)
        previous.insertAdjacentHTML('beforebegin', links(more))
        offset += more.length
        if (more.length < 100) previous.remove()
      } catch (error) {
        notice(body, error)
      } finally {
        previous.disabled = false
      }
    }
}

export async function catalogOrder(body, id) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Folio incorrecto.')
  const order = await api('sales/' + id)
  const { name, phone, address, cp, note } = order.details
  const message = 'Hola, IMPRETAM. Quisiera consultar mi pedido ' + folio(order) + '.'
  body.innerHTML = `<div class="soCheckout">
    <section class="soCard"><div class="soActions">${i('Package', 26)}<h2>${folio(order)}</h2>
      <span class="soPill">${states[order.state]}</span></div>
      <p>${esc(name)} · ${esc(phone)}${address ? `<br>${esc(address)} · CP ${esc(cp)}` : ''}
        ${note ? '<br>' + esc(note) : ''}</p>
      ${order.items
        .map(
          (item, j) => `<div class="soRow"><div><b>${item.qty} × ${esc(item.name)}</b>
        <small>${esc(item.sku)} · ${money(item.unitCents)} c/u</small></div>
        <strong>${money(item.netCents)}</strong>
        ${
          item.digital && ['paid', 'ready', 'sent', 'done'].includes(order.state)
            ? `<button class="linebtn" type="button" data-design="${j}">${i('Download', 16)} Descargar</button>`
            : ''
        }</div>`,
        )
        .join('')}
      <h3>Seguimiento</h3>
      ${order.tracking ? `<p>${esc(order.carrier)} · Guía <strong>${esc(order.tracking)}</strong></p>` : ''}
      <ol class="ccTimeline">${order.events.map((e) => `<li><strong>${states[e.state]}</strong><small>${date(e.created)}</small></li>`).join('')}</ol>
    </section>
    <aside class="soCard"><h2>Resumen del pedido</h2>${catalogTotals(order)}
      ${order.state === 'pending' ? '<p>Pedido registrado sin cobro. Coordina el pago y la entrega con el taller.</p>' : ''}
      <div class="soError" role="alert"></div>
      <a class="btn" href="${whatsapp()}?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer">${i('MessageCircle', 17)} Consultar por WhatsApp</a>
      ${path('pedidos', 'Mis pedidos', 'ClipboardList')}
    </aside></div>`
  for (const btn of $$('[data-design]', body))
    btn.onclick = async () => {
      btn.disabled = true
      $('.soError', body).textContent = ''
      try {
        const { sku } = order.items[btn.dataset.design]
        const file = await api('sales/download', { id, sku }, true)
        download(
          file,
          sku +
            '.' +
            (file.type === 'application/zip' ? 'zip' : file.type === 'model/3mf' ? '3mf' : 'stl'),
        )
      } catch (error) {
        notice(body, error)
      } finally {
        btn.disabled = false
      }
    }
}
