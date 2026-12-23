const $ = (s) => document.querySelector(s)
const moneyFmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
export const money = (n) => moneyFmt.format(n)
export const date = (n) =>
  n
    ? new Date(n).toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'America/Mexico_City',
      })
    : '—'
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export function icon(name, size = 18) {
  const key = name.replace(/(^|-)(\w)/g, (_, sep, c) => c.toUpperCase())
  const el = window.lucide.createElement(window.lucide[key] || window.lucide.Box)
  el.setAttribute('width', size)
  el.setAttribute('height', size)
  el.setAttribute('aria-hidden', 'true')
  el.setAttribute('stroke-width', '1.8')
  return el.outerHTML
}
let hide
const flash = $('#flash')
$('#sheet').addEventListener('close', () => {
  if (!$('#sheet').open) document.body.append(flash)
})
export function toast(message) {
  clearTimeout(hide)
  flash.textContent = message
  flash.hidden = false
  const d = $('dialog[open]') || document.body
  d.append(flash)
  hide = setTimeout(() => (flash.hidden = true), 4800)
}
export function dialog(title, html) {
  const d = $('#sheet')
  document.body.append(flash)
  if (d.open) d.close()
  d.innerHTML = `<div class="modal-head"><h2>${esc(title)}</h2><button type="button" class="icon" aria-label="Cerrar">${icon('X')}</button></div>${html}`
  d.querySelector('.modal-head button').onclick = () => d.close()
  d.showModal()
  d.scrollTop = 0
  return d
}
export function confirm(message) {
  return new Promise((resolve) => {
    const d = $('#ask')
    d.innerHTML = `<h2>Confirmar operación</h2><p>${esc(message)}</p><div class="toolbar end"><button type="button" class="btn">Cancelar</button><button type="button" class="btn primary">Confirmar</button></div>`
    d.returnValue = ''
    d.querySelector('button').onclick = () => d.close('no')
    d.querySelector('.primary').onclick = () => d.close('yes')
    d.onclose = () => resolve(d.returnValue === 'yes')
    d.showModal()
  })
}
export const empty = (msg) => `<p class="empty">${esc(msg)}</p>`
export const table = (heads, rows, fallback = 'Sin registros') =>
  rows.length
    ? `<div class="table-wrap"><table><thead><tr>${heads.map((h) => '<th>' + esc(h) + '</th>').join('')}</tr></thead><tbody>${rows.map((cells) => '<tr>' + cells.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('')}</tbody></table></div>`
    : empty(fallback)
export const stateLabels = {
  pending: 'Pendiente',
  paid: 'Pagado',
  ready: 'Listo',
  sent: 'Enviado',
  done: 'Entregado',
  cancelled: 'Cancelado',
  refunded: 'Devuelto',
  printing: 'En preparación',
  approved: 'Aprobado',
  revoked: 'Revocado',
}
export const badge = (state) =>
  `<span class="badge ${['approved', 'paid', 'done', 'ready'].includes(state) ? 'success' : state === 'pending' ? 'warning' : ''}">${esc(stateLabels[state] || state)}</span>`
export function csv(name, rows) {
  const lines = rows
    .map((row) =>
      row
        .map((x) => {
          const s = String(x ?? '')
          return (
            '"' +
            (/^[=+\-@\s]/.test(s) && typeof x === 'string' ? "'" : '') +
            s.replaceAll('"', '""') +
            '"'
          )
        })
        .join(','),
    )
    .join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', lines], { type: 'text/csv;charset=utf-8' }))
  a.download = 'IMPRETAM-' + name + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export function bind(root, selector, action) {
  root.querySelectorAll(selector).forEach(
    (el) =>
      (el.onclick = async (e) => {
        e.preventDefault()
        el.disabled = true
        try {
          await action(el, e)
        } catch (err) {
          toast(err.message)
        } finally {
          el.disabled = false
        }
      }),
  )
}
export function formSubmit(form, submit) {
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (form.hasAttribute('aria-busy')) return
    form.setAttribute('aria-busy', 'true')
    try {
      await submit(Object.fromEntries(new FormData(form)), form)
    } catch (err) {
      toast(err.message)
    } finally {
      form.removeAttribute('aria-busy')
    }
  }
}
