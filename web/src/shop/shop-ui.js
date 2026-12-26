import { $, i, esc, toast, jump } from '../shared/common.js'
import { appBy, picture } from '../tools/catalog.js'
import { quoteOnly } from './pages.js'
import { amount, cost, colors } from '../shared/tariff.js'

export const money = (n) => (n / 100).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
export const metric = (f) =>
  f.size.map((x) => +x.toFixed(1)).join(' × ') + ' mm · ' + Number(f.volume.toFixed(2)) + ' cm³'
export const payment = (p) => (p === 'mp' ? 'Mercado Pago' : 'Stripe')
export function summary(lines, mode, r) {
  const { prints, ship, total } = amount(lines, mode, r)
  return `<div class="soTotals"><p>Impresión <b>${money(prints)}</b></p><p>${mode === 'envio' ? 'Envío nacional' : 'Recoger en el taller'}<b>${ship ? money(ship) : 'Sin costo'}</b></p><p>Total MXN <strong>${money(total)}</strong></p></div>`
}
function option(values, current) {
  return values.map((v) => `<option ${v === current ? 'selected' : ''}>${esc(v)}</option>`).join('')
}
export function mini(f) {
  return `<div class="soMini">${f.preview && /^data:image\/(png|webp);base64,[a-z0-9+/=]+$/i.test(f.preview) ? `<img alt="" src="${f.preview}">` : appBy(f.kind) && f.kind !== 'stl' ? picture(appBy(f.kind).img) : i('Box', 32)}</div>`
}
export function thumbnail() {
  try {
    const src = $('.canvas canvas')
    if (!src?.width) return ''
    const c = document.createElement('canvas')
    c.width = 180
    c.height = 145
    const ratio = Math.min(180 / src.width, 145 / src.height)
    const w = src.width * ratio,
      h = src.height * ratio
    c.getContext('2d').drawImage(src, (180 - w) / 2, (145 - h) / 2, w, h)
    return c.toDataURL('image/webp', 0.75)
  } catch {
    return ''
  }
}
export const demo = () =>
  `<p class="soDemo">${i('CircleHelp', 16)}<span><b>Modo de prueba.</b> Usa datos y archivos ficticios. El servidor conserva los STL guardados y los pedidos de prueba. No hay cobros ni fabricación.</span></p>`
const filament = {
  Negro: '#26272c', Blanco: '#fff', Rosa: '#ff96c6', Azul: '#2977dc',
  Rojo: '#db3943', Verde: '#218757', Naranja: '#ff8a24', Morado: '#8852cd',
}
const printColors = f => colors.filter(color => f.kind !== 'stl' || color !== 'Como el diseño')
  .map(color => `<label><input type="radio" name="color" value="${esc(color)}" ${f.color === color ? 'checked' : ''} required>
  <span><b style="background:${filament[color] || 'conic-gradient(#ff8a24,#8852cd,#2977dc,#218757,#ff8a24)'}"></b>${esc(color)}</span></label>`).join('')
export const buying = (f, r) => `<div class="soForm">
 ${f.color === 'Como el diseño' ? `<div class="designFinish"><strong>Colores del diseño</strong><small>Material incluido · ${esc(f.mat)}</small></div>` : `<label>Material<select name="mat">${option(['PLA', 'PETG'], f.mat)}</select></label>
 <fieldset class="filaments"><legend>Color de impresión</legend><div>${printColors(f)}</div></fieldset>`}
 <div class="soTwo"><label>Cantidad<input name="qty" type="number" inputmode="numeric" value="${f.qty}" min="1" max="50" required></label><div class="soLinePrice"><small>${quoteOnly ? 'Precio' : 'Subtotal MXN'}</small><strong id="sub">${quoteOnly ? 'Por cotizar' : money(cost(f, r))}</strong></div></div>
 <small id="formula"></small></div>`
export const notice = (d, e) => {
  const target = $('.soError', d)
  if (target) target.textContent = e.message
  else toast(e.message)
}
export const go = (k) => jump('#' + k)
export const path = (page, label, icon, cls = 'linebtn') =>
  `<a href="#${page}" class="${cls}">${i(icon, 17)}${label}</a>`
export const blank = (label, txt, ref = 'tienda', cta = 'Explorar tienda') =>
  `<div class="soCard soEmpty">${i('Package', 40)}<h2>${label}</h2><p>${txt}</p>${path(ref, cta, 'ArrowRight', 'btn')}</div>`
export const folio = (o) => 'IMP-' + o.id.slice(0, 8).toUpperCase()
