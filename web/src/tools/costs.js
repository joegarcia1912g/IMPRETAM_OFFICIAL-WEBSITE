import { whatsapp } from '../shared/contact.js'
import {
  createElement,
  ArrowLeft,
  ArrowRight,
  Calculator,
  ChartNoAxesCombined,
  Gauge,
  Copy,
  Download,
  MessageCircle,
  RotateCcw,
  Info,
  CircleAlert,
  Check,
  Ruler,
} from 'lucide'
import './costs.css'
import { cents, calculateCost, calculateProfit, calculateSpeed, calculateFilament } from './print-calculations.js'
export { calculateCost, calculateProfit, calculateSpeed, calculateFilament }

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const decimal = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 })
const mxn = (n) => money.format(n)
const num = (n) => decimal.format(n)
const precise = (n) => n > 0 && n < 0.01 ? '&lt; 0.01' : num(n)
const safeSpeed = (limit) => precise(limit < 0.01 ? limit : Math.floor(limit * 100) / 100)
const pieces = (n) => num(n) + (n === 1 ? ' pieza' : ' piezas')
const icon = (glyph, size = 18) =>
  createElement(glyph, {
    width: size,
    height: size,
    'stroke-width': 1.9,
    'aria-hidden': 'true',
  }).outerHTML

const field = (key, label, unit, value, max = 100000, min = 0, integer = false) => ({
  key,
  label,
  unit,
  value,
  min,
  max,
  integer,
})
const quantity = field('qty', 'Cantidad', 'pzas', 1, 100000, 1, true)
const tabs = {
  costos: {
    label: 'Costos',
    symbol: Calculator,
    title: 'Costo de impresión',
    intro: 'Usa el peso y el tiempo por pieza que indica tu laminador.',
    fields: [
      field('grams', 'Filamento por pieza', 'g', 65),
      field('kgPrice', 'Precio del filamento', '$/kg', 350),
      field('waste', 'Merma adicional', '%', 0, 1000),
      field('setup', 'Preparación del pedido', '$/pedido', 0),
      field('hours', 'Horas de impresión', 'h', 3, 5000, 0, true),
      field('minutes', 'Minutos adicionales', 'min', 30, 59, 0, true),
      field('watts', 'Potencia promedio', 'W', 120),
      field('kwh', 'Tarifa eléctrica', '$/kWh', 2.5),
      field('wearRate', 'Desgaste de máquina', '$/h', 5),
      field('extras', 'Mano de obra y extras', '$/pza', 15),
      field('markup', 'Recargo sobre costo', '%', 40, 10000),
      quantity,
    ],
    note: 'La preparación se cobra una vez por pedido. La merma aumenta solo los gramos de material. Déjala en cero si el laminador ya incluye todo el consumo.',
  },
  ganancia: {
    label: 'Ganancia',
    symbol: ChartNoAxesCombined,
    title: 'Ganancia por venta',
    intro: 'Calcula cuánto te queda después de cubrir el pedido y las comisiones.',
    fields: [
      field('sale', 'Precio de venta', '$/pza', 120, 1e7),
      field('unitCost', 'Costo de producción', '$/pza', 58, 1e7),
      field('packing', 'Empaque adicional', '$/pza', 5),
      field('fee', 'Comisión sobre venta', '%', 12, 99.99),
      field('goal', 'Margen objetivo', '%', 20, 99.99),
      field('shipping', 'Envío a tu cargo', '$/pedido', 0),
      field('other', 'Otros gastos', '$/pedido', 0),
      quantity,
    ],
    note: 'El margen es la ganancia dividida entre las ventas. Captura solo los gastos que aún no estén incluidos en el costo de producción.',
  },
  velocidad: {
    label: 'Velocidad',
    symbol: Gauge,
    title: 'Velocidad de impresión',
    intro: 'Compara la velocidad que quieres usar con el flujo máximo de tu filamento.',
    fields: [
      field('width', 'Ancho de línea', 'mm', 0.45, 10, 0.01),
      field('layer', 'Altura de capa', 'mm', 0.2, 10, 0.01),
      field('maxFlow', 'Flujo volumétrico máx.', 'mm³/s', 12, 1000, 0.01),
      field('target', 'Velocidad deseada', 'mm/s', 100, 10000, 0.01),
    ],
    note: 'Se estima una línea apoyada sobre la capa anterior con extremos redondos. Para puentes y movimientos cortos, revisa el resultado en el laminador.',
  },
  filamento: {
    label: 'Filamento',
    symbol: Ruler,
    title: 'Metros de filamento',
    intro: 'Convierte gramos a metros y estima cuántas piezas puedes imprimir con lo que te queda.',
    fields: [
      field('weight', 'Peso en la báscula', 'g', 1000),
      field('spool', 'Carrete vacío', 'g', 0),
      field('diameter', 'Diámetro del filamento', 'mm', 1.75, 10, 0.1),
      field('density', 'Densidad del material', 'g/cm³', 1.24, 20, 0.01),
      field('piece', 'Consumo por pieza', 'g', 65, 100000, 0.01),
      field('kgPrice', 'Precio del filamento', '$/kg', 350),
      field('reserve', 'Reserva sin utilizar', 'g', 0),
      quantity,
    ],
    note: 'Si conoces el peso neto, deja el carrete vacío en cero. La densidad inicial es un ejemplo de PLA. Usa el valor indicado por tu fabricante.',
  },
}

const defaults = (tab) => Object.fromEntries(tabs[tab].fields.map((f) => [f.key, f.value]))
const storeKey = (tab) => 'mx3d.calc.v1.' + tab
function valid(value, f) {
  return (
    Number.isFinite(value) &&
    value >= f.min &&
    value <= f.max &&
    (!f.integer || Number.isInteger(value))
  )
}
function read(tab) {
  const values = defaults(tab)
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey(tab)))
    for (const f of tabs[tab].fields) if (valid(saved?.[f.key], f)) values[f.key] = saved[f.key]
  } catch {
    /* Local storage may be unavailable for downloaded pages. */
  }
  return values
}
function persist(tab, values) {
  try {
    localStorage.setItem(storeKey(tab), JSON.stringify(values))
  } catch {
    /* session only */
  }
}

const row = (label, value, tone = '') =>
  `<div class="mx-row ${tone}"><span>${label}</span><b>${value}</b></div>`
const line = (label, n, tone) => row(label, mxn(n), tone)
const result = (label, figure, suffix, tone = '') => `<div class="mx-total ${tone}">
  <span>${label}</span><div><strong>${figure}</strong><small>${suffix}</small></div>
</div>`
function costSummary(v) {
  const c = calculateCost(v)
  const quote = [
    'Simulación personal con valores editables. No es una tarifa de IMPRETAM.',
    'Cantidad de piezas · ' + num(v.qty),
    'Precio por pieza · ' + mxn(c.price) + ' MXN',
    'Total estimado · ' + mxn(c.total) + ' MXN',
  ].join('\n')
  return {
    quote,
    html: `${result('Total estimado para ' + pieces(v.qty), mxn(c.total), 'MXN')}
      <h3>Desglose por pieza</h3>
      ${line('Filamento · ' + precise(c.grams) + ' g', c.material)}
      ${line('Electricidad', c.power)}
      ${line('Desgaste de máquina', c.wear)}
      ${line('Mano de obra y extras', v.extras)}
      ${line('Preparación por pieza', c.setup)}
      ${line('Costo de producción', c.cost, 'mx-subtotal')}
      ${line('Recargo (' + num(v.markup) + ' %)', (c.cost * v.markup) / 100)}
      ${line('Precio por pieza', c.price, 'mx-subtotal mx-emphasis')}
      ${row('Material para el pedido', precise(c.grams * v.qty) + ' g')}
      ${row('Consumo eléctrico del pedido', precise(c.energy * v.qty) + ' kWh')}
      <div class="mx-actions">
        <button class="mx-btn mx-main" type="button" data-copy>${icon(Copy, 16)} Copiar simulación</button>
        <button class="mx-btn" type="button" data-download>${icon(Download, 16)} Descargar</button>
        <a class="mx-btn" href="${whatsapp()}?text=${encodeURIComponent(quote)}" target="_blank" rel="noopener noreferrer">${icon(MessageCircle, 16)} WhatsApp</a>
      </div>
      <div role="status" class="mx-status"></div>`,
  }
}
function profitSummary(v) {
  const c = calculateProfit(v)
  return {
    html: `${result(c.profit < 0 ? 'Pérdida estimada' : 'Ganancia estimada', mxn(c.profit), 'MXN', c.profit < 0 ? 'mx-negative' : '')}
    <h3>Pedido de ${pieces(v.qty)}</h3>
    ${line('Ventas', c.revenue)}
    ${line('Producción y empaque', c.production)}
    ${line('Comisiones', c.commission)}
    ${line('Envío y otros gastos', v.shipping + v.other)}
    ${row('Margen sobre ventas', c.margin === null ? '—' : num(c.margin) + ' %', 'mx-subtotal')}
    ${line('Ganancia por pieza', c.profit / v.qty)}
    ${c.minimum == null ? row('Precio mínimo por pieza', 'Fuera de rango') : line('Precio mínimo por pieza', c.minimum, 'mx-subtotal')}
    ${c.targetPrice === null
      ? `<p class="mx-hint mx-warning">${v.fee + v.goal >= 100
        ? 'La comisión y el margen objetivo deben sumar menos del 100 %.'
        : 'El importe del pedido supera el rango de cálculo. Revisa el precio y la cantidad.'}</p>`
      : line('Precio para un margen de ' + num(v.goal) + ' %', c.targetPrice, 'mx-subtotal mx-emphasis')}
    <p class="mx-hint">El precio mínimo cubre los gastos indicados. El objetivo se calcula por pieza sobre el precio de venta, antes de impuestos.</p>`,
  }
}
function speedSummary(v) {
  const c = calculateSpeed(v)
  const over = c.load > 100 + 1e-8
  return {
    html: `${result('Límite por flujo volumétrico', safeSpeed(c.limit), 'mm/s')}
    <h3>Flujo a ${num(v.target)} mm/s</h3>
    ${row('Flujo requerido', precise(c.flow) + ' mm³/s')}
    ${row('Flujo máximo', num(v.maxFlow) + ' mm³/s')}
    ${row('Uso de capacidad', num(c.load) + ' %', 'mx-subtotal')}
    <div class="mx-meter ${over ? 'mx-over' : ''}"><div style="width:${Math.min(c.load, 100)}%"></div></div>
    ${row('Límite con sección rectangular', safeSpeed(c.rectangularLimit) + ' mm/s')}
    <p class="mx-hint mx-with-icon ${over ? 'mx-warning' : ''}">${icon(over ? CircleAlert : Check, 17)}
      ${over ? 'La velocidad deseada supera el flujo disponible. Reduce la velocidad y revisa la vista previa.' : 'El flujo requerido está dentro del máximo indicado. Confirma los límites mecánicos de tu impresora.'}
    </p>`,
  }
}
function filamentSummary(v) {
  const c = calculateFilament(v)
  return {
    html: `${result('Longitud disponible', precise(c.meters), 'm')}
    <h3>Rendimiento del rollo</h3>
    ${row('Filamento neto', num(c.net) + ' g')}
    ${row('Después de reservar', precise(c.available) + ' g')}
    ${row('Peso por metro', precise(c.massPerMeter) + ' g/m')}
    ${line('Costo por metro', (c.massPerMeter * v.kgPrice) / 1000)}
    ${row('Consumo por pieza', precise(v.piece / c.massPerMeter) + ' m')}
    ${row('Piezas completas', num(c.count), 'mx-subtotal mx-emphasis')}
    ${row('Resto al imprimir el máximo', precise(c.leftover) + ' g')}
    ${row('Pedido de ' + pieces(v.qty), precise(c.order) + ' g', 'mx-subtotal')}
    <p class="mx-hint mx-with-icon ${c.missing ? 'mx-warning' : ''}">${icon(c.missing ? CircleAlert : Check,17)}
      ${c.missing ? 'Faltan ' + precise(c.missing) + ' g para completar el pedido.' : 'Hay suficiente material para este pedido.'}</p>
    <p class="mx-hint">Usa el peso de la pieza con sus soportes y purgas para una estimación más precisa.</p>`,
  }
}
const summaries = {
  costos: costSummary,
  ganancia: profitSummary,
  velocidad: speedSummary,
  filamento: filamentSummary,
}

async function copyQuote(quote, area) {
  const status = area.querySelector('.mx-status')
  try {
    await navigator.clipboard.writeText(quote)
    status.textContent = 'Simulación copiada'
  } catch {
    const fallback = document.createElement('textarea')
    fallback.value = quote
    fallback.readOnly = true
    fallback.setAttribute('aria-label', 'Simulación para copiar')
    status.textContent = 'Copia el texto seleccionado'
    status.append(fallback)
    fallback.select()
    try {
      if (document.execCommand('copy')) status.textContent = 'Simulación copiada'
    } catch {
      /* manual copy */
    }
  }
}
function saveQuote(quote) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\uFEFF', quote], { type: 'text/plain;charset=utf-8' }))
  link.download = 'simulacion-impresion-3d.txt'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 15000)
}

export function mountCosts(root, initial = 'costos') {
  const state = Object.fromEntries(Object.keys(tabs).map((k) => [k, read(k)]))
  root.innerHTML = `<div class="mx-tools">
    <a class="mx-back" href="#inicio">${icon(ArrowLeft, 16)} Inicio</a>
    <h1>Calculadoras de impresión 3D</h1>
    <div class="mx-tabs" role="group" aria-label="Calculadoras">
      ${Object.entries(tabs)
        .map(([k, t]) => `<button type="button" data-tool="${k}">${icon(t.symbol)} ${t.label}</button>`)
        .join('')}
    </div>
    <div class="mx-work"></div>
  </div>`
  const pane = root.querySelector('.mx-work')
  const buttons = root.querySelectorAll('[data-tool]')
  function render(tab) {
    const t = tabs[tab]
    const values = state[tab]
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(tab === btn.dataset.tool)))
    pane.innerHTML = `<section class="mx-panel mx-controls">
      <div class="mx-top">
        <h2>${t.title}</h2>
        <button class="mx-link" type="button" data-reset title="Restablecer valores iniciales">${icon(RotateCcw, 15)} Restablecer</button>
      </div>
      <p class="mx-intro"><strong>Simulación personal.</strong> Los valores iniciales son ejemplos. No representan precios de IMPRETAM.</p>
      <p class="mx-intro">${t.intro}</p>
      ${tab === 'ganancia' ? `<button class="mx-link mx-import" type="button" data-import>${icon(ArrowRight, 15)} Usar mi simulación de Costos</button>` : ''}
      <div class="mx-fields">
        ${t.fields
          .map(
            (f) => `<label class="mx-field"><span>${f.label}</span>
          <span class="mx-input"><input name="${f.key}" type="number" min="${f.min}" max="${f.max}"
            step="${f.integer ? 1 : 'any'}" inputmode="${f.integer ? 'numeric' : 'decimal'}"
            required value="${values[f.key]}"><span>${f.unit}</span>
          </span></label>`,
          )
          .join('')}
      </div>
      <p class="mx-hint mx-with-icon">${icon(Info, 16)}${t.note}</p>
    </section>
    <section class="mx-panel mx-summary" aria-label="Resultados" aria-live="polite"></section>`
    const output = pane.querySelector('.mx-summary')
    const inputs = [...pane.querySelectorAll('input')]
    function update() {
      let issue = ''
      const candidate = {}
      inputs.forEach((input, i) => {
        const f = t.fields[i]
        const value = input.valueAsNumber
        const bad = !valid(value, f)
        input.setAttribute('aria-invalid', String(bad))
        if (bad && !issue)
          issue = `Revisa «${f.label}». Escribe un número ${f.integer ? 'entero ' : ''}entre ${num(f.min)} y ${num(f.max)}.`
        candidate[f.key] = value
      })
      if (!issue && tab === 'filamento' && candidate.spool > candidate.weight) {
        issue = 'El carrete vacío debe pesar igual o menos que el total en la báscula.'
        pane.querySelector('[name=spool]').setAttribute('aria-invalid', 'true')
      }
      if (issue) {
        output.innerHTML = `<p class="mx-hint mx-with-icon mx-warning">${icon(CircleAlert)}${issue}</p>`
        return
      }
      let summary
      try {
        summary = summaries[tab](candidate)
      } catch (error) {
        output.innerHTML = `<p class="mx-hint mx-with-icon mx-warning">${icon(CircleAlert)}<span></span></p>`
        output.querySelector('span').textContent = error.message
        return
      }
      Object.assign(values, candidate)
      persist(tab, values)
      const { html, quote } = summary
      output.innerHTML = html
      output.querySelector('[data-copy]')?.addEventListener('click', () => copyQuote(quote, output))
      output.querySelector('[data-download]')?.addEventListener('click', () => saveQuote(quote))
    }
    function fill(fresh) {
      for (const input of inputs) if (input.name in fresh) input.value = fresh[input.name]
      update()
    }
    inputs.forEach((input) => input.addEventListener('input', update))
    pane.querySelector('[data-reset]').addEventListener('click', () => fill(defaults(tab)))
    pane.querySelector('[data-import]')?.addEventListener('click', () => {
      const c = calculateCost(state.costos)
      fill({ unitCost: cents(c.cost), sale: c.price, qty: state.costos.qty })
    })
    update()
  }
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      const tab = button.dataset.tool
      render(tab)
      // Mirror the active panel in a shareable URL without remounting the page.
      try {
        if (Object.hasOwn(tabs, location.hash.slice(1)))
          history.replaceState(history.state, '', '#' + tab)
      } catch {
        /* Some file viewers restrict history changes. */
      }
    }),
  )
  render(Object.hasOwn(tabs, initial) ? initial : 'costos')
}
