const groups = { filamentos: 'Filamentos', repuestos: 'Repuestos', creaciones: 'Creaciones' }
const keys = ['retailMXN', 'wholesaleMXN', 'minimum']
const labels = ['Público', 'Mayoreo', 'Mínimo']
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const display = (p) => keys.map(k => String(p[k] ?? ''))

function parseValue(raw, column) {
  const text = raw.trim()
  if (!text) return null
  if (column === 2)
    return /^\d+$/.test(text) && +text > 0 && +text <= 9999 ? +text : NaN
  const n = text.replace(',', '.')
  return /^\d+(?:\.\d{1,2})?$/.test(n) && +n > 0 && +n <= 9999999.99 ? +n : NaN
}

function validate(row) {
  const [retailMXN, wholesaleMXN, minimum] = row.fields.map(parseValue)
  row.values = { sku: row.product.sku, retailMXN, wholesaleMXN, minimum }
  row.changed = keys.some(k => row.values[k] !== (row.product[k] ?? null))
  if (Number.isNaN(retailMXN) || Number.isNaN(wholesaleMXN))
    return 'Usa precios de 0.01 a 9,999,999.99 MXN, sin separador de miles.'
  if (Number.isNaN(minimum)) return 'El mínimo debe ser un entero de 1 a 9999.'
  if (wholesaleMXN !== null && (retailMXN === null || wholesaleMXN >= retailMXN))
    return 'El precio de mayoreo debe ser menor que el precio público.'
  if ((wholesaleMXN === null) !== (minimum === null))
    return 'Completa juntos el precio de mayoreo y el mínimo de piezas.'
  if (row.product.sku.endsWith('-STL') && wholesaleMXN !== null && minimum !== 1)
    return 'Para archivos digitales STL el mínimo de mayoreo es 1.'
  return ''
}

// Excel usa tabuladores al copiar y coma o punto y coma al exportar.
function parseSheet(text) {
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const first = input.split('\n', 1)[0]
  const separator = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ','
  const lines = []
  let cells = [], field = '', quoted = false
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (c === '"') {
      if (quoted && input[i + 1] === '"') { field += '"'; i++ }
      else quoted = !quoted
    } else if (!quoted && (c === separator || c === '\n')) {
      cells.push(field.trim())
      field = ''
      if (c === '\n') { lines.push(cells); cells = [] }
    } else field += c
  }
  if (quoted) throw Error('El archivo contiene comillas sin cerrar.')
  lines.push([...cells, field.trim()])
  return lines.filter(line => line.some(Boolean))
}

function importSheet(text, rows) {
  const lines = parseSheet(text)
  if (!lines.length) throw Error('Pega las filas de Excel o elige un archivo CSV.')
  const headings = lines[0].map(fold)
  const withHeader = ['codigo', 'sku'].includes(headings[0])
  const columns = withHeader
    ? labels.map(label => headings.indexOf(fold(label)))
    : [1, 2, 3]
  const width = withHeader ? lines.shift().length : 4
  if (!lines.length || columns.includes(-1))
    throw Error('Usa las columnas Código, Público, Mayoreo y Mínimo. Puedes descargar la plantilla CSV.')
  const byCode = new Map(rows.map(row => [row.product.sku.toUpperCase(), row]))
  const updates = new Map()
  for (const line of lines) {
    const code = line[0].replace(/^'(?=[=+@-])/, '').toUpperCase()
    const row = byCode.get(code)
    if (!row) throw Error('Código desconocido en la hoja «' + code.slice(0, 60) + '».')
    if (updates.has(row)) throw Error('Código repetido en la hoja «' + code + '».')
    if (line.length !== width) throw Error('Revisa el número de columnas de «' + code + '».')
    updates.set(row, columns.map(i => line[i]))
  }
  for (const [row, values] of updates) row.fields = values
  return updates.size
}

function downloadSheet(rows) {
  const table = [
    ['Código', 'Nombre', 'Categoría', ...labels],
    ...rows.map(({ product: p, fields }) => [p.sku, p.name, groups[p.category], ...fields]),
  ]
  const cell = s => '"' + s.replace(/^(?=\s*[=+@-])/, "'").replaceAll('"', '""') + '"'
  const csv = table.map(line => line.map(cell).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  link.download = 'IMPRETAM-precios-internos.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function fields(values, name) {
  return labels.map((label, column) => `<label>
    <span>${label}</span><input aria-label="${label} · ${escape(name)}" inputmode="${column === 2 ? 'numeric' : 'decimal'}"
    data-column="${column}" value="${escape(values[column] ?? '')}" placeholder="—" autocomplete="off"></label>`).join('')
}

export function mountPrices(root, products, save) {
  const rows = products.map((product, index) => ({
    product, index, fields: display(product), search: fold(product.sku + ' ' + product.name),
  }))
  root.innerHTML = `<fieldset class="pcPanel">
    <legend>Precios de venta</legend>
    <p>Precios por pieza en MXN. El mínimo indica cuántas piezas activan el mayoreo. Para archivos STL es 1.
      Deja los tres campos vacíos para cotizar el producto.</p>
    <div class="pcFilters">
      <label>Buscar<input type="search" placeholder="Código o nombre"></label>
      <label>Categoría<select data-group><option value="">Todas</option>
        ${Object.entries(groups).map(([key,label]) => `<option value="${key}">${label}</option>`).join('')}
      </select></label>
      <label>Mostrar<select data-view>
        <option value="">Todos</option><option value="missing">Sin precio</option>
        <option value="changed">Con cambios</option><option value="error">Con errores</option>
      </select></label>
    </div>
    <details class="pcGroup">
      <summary>Aplicar precios en grupo</summary>
      <p>Se aplican a todos los resultados del filtro. Los campos en blanco conservan su valor actual.</p>
      <div class="pcBulk">${fields([], 'Grupo')}<button type="button" data-apply>Aplicar</button></div>
      <button type="button" data-clear>Quitar precios de los resultados</button>
    </details>
    <details>
      <summary>Pegar de Excel o importar CSV</summary>
      <p>Una fila por producto en este orden, con o sin encabezados. Los códigos se buscan en todo el catálogo.
        Las celdas vacías borran el dato de esa columna.</p>
      <label>Código · Público · Mayoreo · Mínimo
        <textarea rows="4" placeholder="Pega aquí las cuatro columnas de Excel"></textarea>
      </label>
      <div class="pcTools"><button type="button" data-paste>Leer filas</button>
        <label>Abrir CSV<input type="file" accept=".csv,.tsv,text/csv"></label>
        <button type="button" data-export>Descargar CSV del filtro</button>
      </div>
      <small>El CSV es de uso interno e incluye los precios de mayoreo.</small>
    </details>
    <div class="pcInfo" role="status"></div>
    <div class="pcList" role="group" aria-label="Productos">
      <div class="pcHead" aria-hidden="true"><b>Producto</b><b>Público</b><b>Mayoreo</b><b>Mínimo</b></div>
      <div class="pcResults"></div>
    </div>
    <div class="pcActions">
      <div><strong data-count></strong><small>Guardar en este equipo no publica los precios en línea.</small></div>
      <button type="button" data-reset>Descartar cambios</button>
      <button type="button" data-save>Guardar en este equipo</button>
    </div>
  </fieldset>`
  const $ = s => root.querySelector(s)
  const panel = $('.pcPanel'), results = $('.pcResults'), status = $('.pcInfo')
  const search = $('input[type=search]'), group = $('[data-group]'), view = $('[data-view]')
  const saveButton = $('[data-save]')
  let visible = []
  function showCounts() {
    const changes = rows.filter(row => row.changed).length
    const errors = rows.filter(row => row.error).length
    $('[data-count]').textContent = changes + ' con cambios · ' + errors + ' con errores'
    $('[data-reset]').disabled = !changes
    saveButton.disabled = !changes || !!errors
    $('[data-apply]').textContent = 'Aplicar a ' + visible.length
    for (const id of ['apply', 'clear', 'export']) $('[data-' + id + ']').disabled = !visible.length
  }
  function render(message = '') {
    for (const row of rows) row.error = validate(row)
    const term = fold(search.value)
    visible = rows.filter(row =>
      (!group.value || row.product.category === group.value) && row.search.includes(term) &&
      (!view.value || (view.value === 'missing' ? !row.fields[0].trim() : row[view.value])))
    status.textContent = message || `${visible.length} de ${rows.length} productos`
    results.innerHTML = visible.map(({ index, product, fields: prices, changed, error }) =>
      `<div class="pcRow" data-index="${index}" data-changed="${changed}">
        <div><b>${escape(product.name)}</b><small>${escape(product.sku)} · ${groups[product.category]}</small></div>
        ${fields(prices, product.sku)}
        <div class="pcError" role="alert">${error}</div>
      </div>`).join('') || '<p>Sin resultados para estos filtros.</p>'
    $('.pcList').scrollTop = 0
    showCounts()
  }
  for (const control of [search, group, view]) control.oninput = () => render()
  results.oninput = e => {
    const el = e.target.closest('.pcRow')
    const row = rows[el.dataset.index]
    row.fields[e.target.dataset.column] = e.target.value
    row.error = validate(row)
    el.querySelector('.pcError').textContent = row.error
    el.dataset.changed = String(row.changed)
    status.textContent = `${visible.length} de ${rows.length} productos`
    showCounts()
  }
  $('[data-apply]').onclick = () => {
    const controls = [...root.querySelectorAll('.pcBulk input')]
    const values = controls.map(el => el.value.trim())
    if (!values.some(Boolean) || values.map(parseValue).some(Number.isNaN)) {
      status.textContent = 'Indica un precio válido o un mínimo de 1 a 9999.'
      return
    }
    for (const row of visible) row.fields = values.map((v, i) => v || row.fields[i])
    controls.forEach(el => { el.value = '' })
    render('Se modificaron ' + visible.length + ' filas. Revisa los cambios antes de guardar.')
  }
  $('[data-clear]').onclick = () => {
    if (!window.confirm(`¿Dejar ${visible.length} productos sin precio para cotizarlos?`)) return
    for (const row of visible) row.fields = ['', '', '']
    render('Precios retirados. Revisa los cambios antes de guardar.')
  }
  function load(text) {
    try {
      const count = importSheet(text, rows)
      search.value = group.value = view.value = ''
      $('textarea').value = ''
      render(`${count} filas leídas. Revisa los cambios antes de guardar.`)
    } catch (e) { status.textContent = e.message }
  }
  $('[data-paste]').onclick = () => load($('textarea').value)
  $('input[type=file]').onchange = async e => {
    const file = e.target.files[0]
    if (!file) return
    panel.disabled = true
    try {
      if (file.size > 2000000) throw Error('El CSV debe pesar menos de 2 MB.')
      load(await file.text())
    } catch (err) { status.textContent = err.message }
    finally { panel.disabled = false; e.target.value = '' }
  }
  $('[data-export]').onclick = () => downloadSheet(visible)
  $('[data-reset]').onclick = () => {
    if (!window.confirm('¿Descartar todos los cambios de precios sin guardar?')) return
    for (const row of rows) row.fields = display(row.product)
    render()
  }
  saveButton.onclick = async () => {
    const changed = rows.filter(row => row.changed)
    if (!changed.length || rows.some(row => row.error) || panel.disabled) return
    const removed = changed.filter(row => row.values.retailMXN === null).length
    const wholesale = changed.filter(row => row.values.wholesaleMXN !== null).length
    if (!window.confirm(`¿Guardar ${changed.length} cambios en este equipo, incluidos los de otros filtros?\n` +
      `${changed.length - removed} con precio público, ${wholesale} con mayoreo y ${removed} para cotizar.\n` +
      'La tienda en línea seguirá igual.')) return
    panel.disabled = true
    status.textContent = 'Guardando en este equipo…'
    try {
      await save(changed.map(row => row.values))
      for (const row of changed) Object.assign(row.product, row.values)
      render(`${changed.length} precios guardados en este equipo.`)
    } catch (e) { status.textContent = e.message || 'No se pudieron guardar los precios.' }
    finally { panel.disabled = false }
  }
  render()
}
