import { $, $$, i, modal, download, toast, store, read } from '../shared/common.js'
import { stl, mf, stlZip } from './export.js'
import './exportOptions.css'

const slicers = [
  [
    'bambu',
    'Bambu Studio',
    'Boxes',
    'Se guardan los nombres de las piezas y su orden de filamento para Bambu Studio.',
  ],
  [
    'orca',
    'OrcaSlicer',
    'Layers',
    'El 3MF incluye la lista de piezas y su orden de filamento para OrcaSlicer.',
  ],
  ['prusa', 'PrusaSlicer', 'Box', 'El 3MF agrupa los volúmenes por pieza para PrusaSlicer.'],
  [
    'other',
    'Otro laminador',
    'Settings2',
    '3MF estándar con colores de referencia. Algunos laminadores solo leen la geometría.',
  ],
]
const formats = [
  ['3mf', '3MF', 'Modelo con colores de referencia y piezas con nombre.', 'Layers'],
  [
    'zip',
    'ZIP de archivos STL',
    'Un archivo por pieza. Impórtalos juntos para conservar la posición.',
    'FileBox',
  ],
  ['stl', 'STL', 'Toda la geometría en un solo archivo, sin color.', 'Box'],
]
export function exportOptions({ model, prefix, info, title, onProject, onQuote }) {
  const actions = onQuote
    ? `<div class="exportActions">
      <button type="button" data-quote aria-label="Cotizar impresión" aria-describedby="quoteHelp">
        ${i('Printer', 23)}
        <span><b>Cotizar impresión</b><span id="quoteHelp">¿Sin impresora? En IMPRETAM imprimimos tu diseño en México.</span></span>
        ${i('ChevronRight', 19)}
      </button>
      <button type="button" data-files aria-label="Exportar archivos" aria-describedby="filesHelp" aria-expanded="false" aria-controls="exportFiles">
        ${i('Download', 23)}
        <span><b>Exportar archivos</b><span id="filesHelp">Descarga gratis en 3MF, STL o ZIP${onProject ? ', o guarda el proyecto editable' : ''}.</span></span>
        ${i('ChevronDown', 19)}
      </button>
    </div>`
    : ''
  const d = modal(
    title,
    `<div class="exportPanel">
    <div class="exportInfo">${info}</div>
    ${actions}
    <div id="exportFiles" ${onQuote ? 'hidden' : ''}>
    <h3>Laminador para 3MF</h3>
    <div class="exportSlicers" role="group" aria-label="Laminador para 3MF">
      ${slicers.map(([id, label, icon]) => `<button type="button" data-slicer="${id}">${i(icon, 18)}${label}</button>`).join('')}
    </div>
    <p id="slicerHint" role="status"></p>
    <h3>Descargar gratis</h3>
    ${formats.map(([format, label, desc, icon]) => `<button type="button" class="format" data-format="${format}">${i(icon, 23)}<span><b>${label}</b>${desc}</span>${i('Download', 18)}</button>`).join('')}
    <p class="exportErr" role="alert" hidden></p>
    <div id="projectOptions"></div>
    <p class="exportCheck">Revisa tu impresora, filamentos, escala y capas en el laminador. No se incluyen perfiles de máquina ni pausas.</p>
    </div>
  </div>`,
  )
  d.scrollTop = 0
  if (onQuote) {
    $('[data-quote]', d).onclick = () => {
      d.close()
      onQuote()
    }
    const files = $('#exportFiles', d)
    const toggle = $('[data-files]', d)
    toggle.onclick = () => {
      files.hidden = !files.hidden
      toggle.setAttribute('aria-expanded', String(!files.hidden))
    }
  }
  let active
  const choices = $$('[data-slicer]', d)
  const select = (key) => {
    const choice = slicers.find(([id]) => id === key) || slicers[0]
    active = choice[0]
    for (const item of choices) item.setAttribute('aria-pressed', item.dataset.slicer === active)
    $('#slicerHint', d).textContent = choice[3]
  }
  select(read('slicer', 'bambu'))
  for (const item of choices)
    item.onclick = () => {
      select(item.dataset.slicer)
      store('slicer', active)
    }
  const err = $('.exportErr', d)
  for (const b of $$('[data-format]', d))
    b.onclick = () => {
      const format = b.dataset.format
      try {
        const file =
          format === '3mf' ? mf(model, active) : format === 'zip' ? stlZip(model, prefix) : stl(model)
        download(file, `${prefix}.${format}`)
        d.close()
        toast('Archivo ' + format.toUpperCase() + ' generado')
      } catch {
        err.textContent = 'No se pudo exportar. Intenta reducir el detalle de la malla.'
        err.hidden = false
      }
    }
  onProject?.()
  return d
}
