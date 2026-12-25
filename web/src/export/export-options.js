import { $, $$, esc, i, modal, download, toast } from '../shared/common.js'
import { stl, mf, stlZip } from './export.js'
import { partFilaments } from './export-colors.js'
import { modelParts } from './export-parts.js'
import { mountSlicer } from './slicer.js'

const modelDescription = 'Piezas con nombre y colores de referencia.'
const formats = [
  ['3mf', '3MF', modelDescription, 'Layers'],
  [
    'zip',
    'ZIP de archivos STL',
    'Un archivo por pieza. Impórtalos juntos para conservar la posición.',
    'FileBox',
  ],
  ['stl', 'STL', 'Toda la geometría en un solo archivo, sin color.', 'Box'],
]

function filamentGuide(model) {
  // A single uniform upload can only yield one color, even if it has many shells.
  const groups = partFilaments(modelParts(model, { splitUploads: false }))
  if (!groups) return ''
  const rows = Array.from(groups, ([hex, names], i) =>
    `<li><span style="background:${hex}" aria-hidden="true"></span><code>${hex}</code>
      <strong>F${i + 1}</strong> ${esc(names.join(', '))}</li>`,
  )
  return `<h3>Filamentos por pieza</h3><ul>${rows.join('')}</ul>
    <p>Si todo aparece con el filamento 1, añade hasta tener ${groups.size} filamentos en el proyecto.
    En <b>Preparar → Objetos</b>, despliega el modelo y haz clic derecho en cada pieza → <b>Cambiar filamento</b>.</p>`
}

export function exportOptions({ model, prefix, info, title, onProject, onQuote, original }) {
  const actions = onQuote
    ? `<div class="exportActions">
      <button type="button" data-quote aria-label="Cotizar impresión" aria-describedby="quoteHelp">
        ${i('Printer', 23)}
        <span><b>Cotizar impresión</b><span id="quoteHelp">¿Sin impresora? En IMPRETAM imprimimos tu diseño en México.</span></span>
        ${i('ChevronRight', 19)}
      </button>
      <button type="button" data-files aria-label="Exportar archivos" aria-describedby="filesHelp" aria-expanded="false" aria-controls="exportFiles">
        ${i('Download', 23)}
        <span><b>Exportar archivos</b><span id="filesHelp">Abre tu laminador o descarga en 3MF, STL o ZIP.</span></span>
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
    <div data-laminador></div>
    <div data-filaments hidden></div>
    <h3>Descargar gratis</h3>
    ${formats.map(([format, label, desc, icon]) => `<button type="button" class="format" data-format="${format}">${i(icon, 23)}<span><b>${label}</b>${desc}</span>${i('Download', 18)}</button>`).join('')}
    <p class="exportErr" role="alert" hidden></p>
    <div id="projectOptions"></div>
    <p class="exportCheck">Comprueba la impresora, los filamentos, la escala y las capas antes de imprimir. Los archivos generados aquí no incluyen perfiles de máquina ni pausas.</p>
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
  const guide = $('[data-filaments]', d)
  let guideHtml
  const slicer = mountSlicer($('[data-laminador]', d), {
    getFile: (key) => mf(model, key),
    original,
    onSelect: (key, full) => {
      $('[data-format="3mf"] span', d).innerHTML = full
        ? '<b>3MF original</b>Proyecto completo sin cambios.'
        : `<b>3MF</b>${modelDescription}`
      if (key === 'bambu' && !full && guideHtml === undefined) {
        guideHtml = filamentGuide(model)
        guide.innerHTML = guideHtml
      }
      guide.hidden = full || key !== 'bambu' || !guideHtml
    },
  })
  const err = $('.exportErr', d)
  for (const b of $$('[data-format]', d))
    b.onclick = () => {
      const format = b.dataset.format
      try {
        const file =
          format === '3mf' ? slicer.file() : format === 'zip' ? stlZip(model, prefix) : stl(model)
        download(file, file === original ? original.name : `${prefix}.${format}`)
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
