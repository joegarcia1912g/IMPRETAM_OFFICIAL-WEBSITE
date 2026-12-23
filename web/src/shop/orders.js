import { whatsapp } from '../shared/contact.js'
import { $, $$, i, esc, download } from '../shared/common.js'
import { states } from '../shared/tariff.js'
import { session, api } from './session.js'
import { metric, payment, summary, demo, notice, path, folio } from './shop-ui.js'
import { fileOf } from './session.js'
import { catalogOrder, salesHistory } from './sales-orders.js'

export { salesHistory }

export async function pay(id) {
  const { url } = await api('orders/' + id + '/pay', {})
  if (new URL(url).protocol !== 'https:') throw Error('Revisa el enlace del pedido.')
  location.assign(url)
}
export async function detail(body, key, view) {
  if (key.startsWith('venta-')) return catalogOrder(body,key.slice(6))
  const ref = 'orders/' + key
  let o = await api(ref)
  const f = o.details
  let warning = ''
  if (o.state === 'pending') {
    try {
      o = await api(ref + '/verify', {})
    } catch (e) {
      warning = e.message
    }
  }
  const next = {
    paid: 'printing',
    printing: 'ready',
    ready: f.mode === 'envio' ? 'sent' : 'done',
    sent: 'done',
  }[o.state]
  body.innerHTML = `<div class="soCheckout"><section class="soCard">
 <div class="soActions">${i(o.state === 'pending' ? 'CreditCard' : 'CircleCheck', 28)}<h2>${folio(o)}</h2><span class="soPill">${states[o.state]}</span></div>
 ${o.state === 'demo' ? demo() : ''}
 <p>${esc(f.name)} · ${esc(f.phone)}<br>${f.mode === 'envio' ? esc(f.address) + ' · CP ' + esc(f.cp) : 'Recoger en taller'}<br>${esc(f.note)}</p>
 ${f.items.map((line, j) => `<div class="soRow"><div><b>${line.qty} × ${esc(line.name)}</b><small>${metric(line)} · ${line.mat} · ${esc(line.color)}</small><small>${esc(line.finish)}</small></div><button class="linebtn" data-dl="${j}">${i('Download', 16)} STL</button></div>`).join('')}</section>
 <aside class="soCard"><h2>${payment(o.provider)}</h2>${summary(f.items, f.mode, f.rates)}
 <div class="soError" role="alert">${esc(warning)}</div>
 ${o.state === 'pending' ? `<button id="payNow" class="btn">Ir al pago ${i('ArrowUpRight', 16)}</button><button class="linebtn" id="verify">Verificar pago</button>` : ''}
 ${session.admin && next ? `<button id="advance" class="btn">Cambiar a «${states[next]}»</button>` : ''}
 ${path('pedidos', 'Mis pedidos', 'ClipboardList', 'linebtn')}
 <a class="textbutton" href="${whatsapp()}?text=${encodeURIComponent('Hola IMPRETAM, quiero consultar mi pedido ' + folio(o))}" rel="noopener noreferrer" target="_blank">${i('MessageCircle', 17)} Consultar por WhatsApp</a>
 <a class="textbutton" href="mailto:impretam3d@gmail.com?subject=${folio(o)}">impretam3d@gmail.com</a>
 </aside></div>`
  for (const b of $$('[data-dl]', body))
    b.onclick = async () => {
      try {
        const file = await fileOf(f.items[b.dataset.dl])
        download(file, file.name)
      } catch (e) {
        notice(body, e)
      }
    }
  if ($('#payNow', body)) {
    $('#verify', body).onclick = view
    $('#payNow', body).onclick = async (e) => {
      const b = e.currentTarget
      b.disabled = true
      try {
        await pay(key)
      } catch (e) {
        notice(body, e)
      } finally {
        b.disabled = false
      }
    }
  }
  if ($('#advance', body))
    $('#advance', body).onclick = async () => {
      try {
        await api(ref + '/status', { state: next })
        view()
      } catch (e) {
        notice(body, e)
      }
    }
}
