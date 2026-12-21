const $ = (s) => document.querySelector(s)
const labels = {
  inventory: ['Inventario', 'Unidades', 'Registra existencias físicas por artículo.'],
  costs: ['Costos', 'MXN', 'Registra costos internos sin cambiar las tarifas de venta.'],
  promos: ['Promociones', 'Descuento (%)', 'Borradores internos. No se aplican al carrito.'],
}
const form = $('form'),
  reference = form.elements.reference,
  amount = form.elements.amount,
  statusLine = $('[role=status]')
let area,
  revision = 0,
  after = '',
  busy = false
async function request(path, data) {
  const r = await fetch(
    '/panel/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {},
  )
  if (!r.ok || !r.headers.get('Content-Type')?.includes('application/json'))
    throw Error(
      r.status === 409
        ? 'La referencia ya existe o cambió. Vuelve a abrir la sección y edita la fila.'
        : 'Comprueba tu acceso y los datos e inténtalo de nuevo.',
    )
  return r.json()
}
async function run(task) {
  if (busy) return
  busy = true
  statusLine.textContent = 'Procesando…'
  document.querySelectorAll('button,input').forEach((el) => (el.disabled = true))
  try {
    await task()
  } catch (e) {
    statusLine.textContent = e.message
  } finally {
    busy = false
    document.querySelectorAll('button,input').forEach((el) => (el.disabled = false))
  }
}
form.onreset = () => {
  revision = 0
  reference.readOnly = false
}
async function load(key, append = false) {
  const { rows, more } = await request(key + (append ? '?after=' + encodeURIComponent(after) : ''))
  area = key
  const [title, unit, hint] = labels[key]
  $('section').hidden = false
  $('h2').textContent = title
  $('#hint').textContent = hint
  $('#unit').textContent = unit
  amount.max = key === 'promos' ? 100 : key === 'costs' ? 1e7 : 1e9
  amount.step = key === 'costs' ? 0.01 : 1
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.setAttribute('aria-pressed', b.textContent === title))
  if (!append) {
    form.reset()
    $('tbody').replaceChildren()
  }
  for (const row of rows) {
    const tr = $('tbody').insertRow()
    const value = key === 'costs' ? row.value / 100 : row.value
    for (const text of [
      row.name,
      key === 'costs'
        ? value.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
        : value + ' ' + unit,
      new Date(row.updated).toLocaleDateString('es-MX'),
    ])
      tr.insertCell().textContent = text
    const edit = document.createElement('button')
    edit.textContent = 'Editar'
    edit.onclick = () => {
      reference.value = row.name
      reference.readOnly = true
      revision = row.revision
      amount.value = value
      amount.focus()
    }
    tr.insertCell().append(edit)
    after = row.name
  }
  $('#more').hidden = !more
  statusLine.textContent = $('tbody').rows.length + ' registros visibles'
}
$('#more').onclick = () => run(() => load(area, true))
form.onsubmit = (e) => {
  e.preventDefault()
  run(async () => {
    const value = area === 'costs' ? Math.round(amount.valueAsNumber * 100) : amount.valueAsNumber
    await request(area, { name: reference.value.trim(), value, revision })
    await load(area)
    statusLine.textContent = 'Cambios guardados.'
  })
}
run(async () => {
  const { email, allowed } = await request('me')
  $('#account').textContent = email
  for (const key of allowed) {
    const b = document.createElement('button')
    b.textContent = labels[key][0]
    b.onclick = () => run(() => load(key))
    $('nav').append(b)
  }
  await load(allowed[0])
})
