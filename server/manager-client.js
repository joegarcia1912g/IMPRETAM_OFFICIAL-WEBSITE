import { mountPrices } from './prices-client.js'

const $ = s => document.querySelector(s)
const token = location.hash.slice(1) || sessionStorage.getItem('manager')
history.replaceState(null, '', '/precios')
if (token) sessionStorage.setItem('manager', token)
const mxn = n => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
const calc = $('#margin')
calc.onsubmit = e => e.preventDefault()
calc.oninput = () => {
  const { cost, percent, retail } = calc.elements
  const result = calc.querySelector('output')
  result.textContent = ''
  if (!calc.matches(':valid')) return
  // Use cents and basis points, rounding the target up to preserve the margin.
  const cents = Math.round(cost.valueAsNumber * 100)
  const target = Math.ceil(cents * 10000 / (10000 - Math.round(percent.valueAsNumber * 100)))
  const discount = Math.round(retail.valueAsNumber * 100) - target
  result.textContent = 'Precio mínimo por pieza de ' + mxn(target / 100) + ' MXN.' +
    (!retail.value ? '' : discount > 0
      ? ' Puedes descontar hasta ' + mxn(discount / 100) + ' por pieza.'
      : ' El precio público no permite un descuento con ese margen.')
}
const message = e => { $('#notice').textContent = e?.message || '' }
async function request(path, payload = {}) {
  const r = await fetch('/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(payload),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error)
  return data
}
function download(name, type, text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}

function addRow(target, values, label, handler) {
  const row = target.insertRow()
  for (const value of values) row.insertCell().textContent = value
  const td = row.insertCell()
  if (!handler) { td.textContent = label; return }
  const button = document.createElement('button')
  button.className = 'secondary'
  button.textContent = label
  button.onclick = handler
  td.append(button)
}
let sheet, account, busy = false
const lookup = $('#lookup')
const sale = $('#sale')
const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Mexico_City' })
sale.elements.date.max = sale.elements.date.value = date.format(new Date())

function refreshProducts() {
  const select = sale.elements.sku
  const eligible = sheet.products.filter(p => p.wholesaleMXN && !p.sku.endsWith('-STL'))
  select.replaceChildren(new Option(eligible.length ? 'Elige un producto' : 'Primero guarda precios de mayoreo', ''))
  for (const p of eligible) select.add(new Option(p.sku + ' · ' + p.name, p.sku))
  sale.querySelector('button').disabled = !eligible.length
}
async function review(action, fields = {}) {
  if (busy) return
  const id = lookup.elements.account.value.trim()
  if (!id || (action !== 'status' && id !== account)) return
  busy = true
  message()
  try {
    const data = await request('wholesale', { ...fields, account:id, action })
    if (id !== lookup.elements.account.value.trim()) return
    account = id
    $('#review').hidden = false
    $('#reviewAccount').textContent = id
    $('.metrics').innerHTML = [[30,data.monthly],[365,data.annual]].map(([days, period]) =>
      `<div>Últimos ${days} días<strong>${mxn(period.net)} · ${period.qty} piezas</strong>${period.qualified ? 'Cumple' : 'En progreso'}</div>`).join('')
    $('#approve').disabled = !data.qualified || data.approved
    $('#revoke').disabled = !data.expiresAt || data.expiresAt <= Date.now()
    $('#state').textContent = data.approved ? 'Vigente hasta ' + date.format(data.expiresAt) :
      data.qualified ? 'Cumple los requisitos. Revisa sus compras.' : 'Sin acceso a mayoreo'
    const table = $('#sales')
    table.replaceChildren()
    for (const line of data.lines)
      addRow(table, [line.date, line.folio, line.sku, line.qty, mxn(line.net)], line.voided ? 'Anulada' : 'Anular',
        line.voided ? null : () => {
          if (confirm('¿Anular esta línea y recalcular el acceso?')) review('void', {id:line.id})
        })
    if (action === 'add') {
      sale.elements.sku.value = sale.elements.net.value = sale.elements.qty.value = ''
    }
  } catch (e) { message(e) }
  finally { busy = false }
}
lookup.oninput = () => {
  $('#review').hidden = true
  account = null
  sale.reset()
  sale.elements.date.value = date.format(new Date())
}
lookup.onsubmit = e => { e.preventDefault(); review('status') }
sale.onsubmit = e => {
  e.preventDefault()
  const data = Object.fromEntries(new FormData(sale))
  if (confirm('¿Verificaste la venta pagada ' + data.folio + ' por ' + mxn(+data.net) + '?'))
    review('add', {...data, qty:Number(data.qty)})
}
$('#approve').onclick = () => {
  if (confirm('¿Autorizar precios de mayoreo durante 90 días mientras cumpla los requisitos?')) review('approve')
}
$('#revoke').onclick = () => { if (confirm('¿Retirar el acceso a este cliente?')) review('revoke') }

async function subscribers(remove) {
  try {
    const rows = await request('subscribers', {remove})
    $('#emails').replaceChildren()
    for (const {email, consent_at} of rows) {
      addRow($('#emails'), [email, date.format(consent_at)], 'Dar de baja', () => {
        if (confirm('¿Retirar este correo del boletín?')) subscribers(email)
      })
    }
    $('#downloadList').disabled = !rows.length
    $('#downloadList').onclick = () => download('boletin.csv', 'text/csv',
      'Correo,Fecha\r\n' + rows.map(r => r.email + ',' + date.format(r.consent_at)).join('\r\n'))
  } catch (e) { message(e) }
}
$('#exportRetail').onclick = async () => {
  try { download('precios.json', 'application/json', JSON.stringify(await request('export'), null, 2) + '\n') }
  catch (e) { message(e) }
}
async function init() {
  sheet = await request('prices')
  mountPrices($('#priceTable'), sheet.products, async changes => {
    const updated = await request('save', {revision:sheet.revision,changes})
    sheet.revision = updated.revision
  })
  const tabs = document.querySelectorAll('[data-tab]')
  for (const btn of tabs) btn.onclick = () => {
    message()
    for (const item of tabs) {
      item.setAttribute('aria-pressed', String(item === btn))
      $('#' + item.dataset.tab).hidden = item !== btn
    }
    if (btn.dataset.tab === 'wholesale') {
      refreshProducts()
      if (account) review('status')
    }
    if (btn.dataset.tab === 'subscribers') subscribers()
  }
  tabs[0].click()
}
init().catch(e => { $('#prices').textContent = 'El panel no está disponible.'; message(e) })
