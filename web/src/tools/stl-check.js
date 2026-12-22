import { esc, i, read, store, download } from '../shared/common.js'
import { bedPlan, usableBed, maxBytes } from './stl-analysis.js'
import { layerPanel } from './stl-layer-panel.js'
import { openSlicerFile } from '../export/slicer.js'
import Inspector from './stl-check-worker.js?worker'
import { mountSources } from './model-sources.js'
import { hasProjectChoices, sourceProject, takeBuildItem, takeReviewFile } from './model-transfer.js'
import './stl-check.css'

const format = (n) => n.toLocaleString('es-MX', { maximumFractionDigits: 3 })
const units = ['Ancho X', 'Fondo Y', 'Altura Z']
const defaults = [220, 220, 250]

// Project two bounding boxes at the same scale. The STL stays in the analysis worker.
function envelope(bed, size) {
  const [x, y, z] = bed.map((axis, k) => Math.max(axis, size?.[k] || 0))
  const scale = Math.min(318 / (x + y), 166 / (z + (x + y) * 0.36))
  function box([w, d, h], cls) {
    const point = (a, b, c) =>
      [
        170 + (a - w / 2 - (b - d / 2)) * scale,
        178 + ((a + b - (w + d + x + y) / 2) * 0.36 - c) * scale,
      ].join(',')
    const corners = [
      [0, 0],
      [w, 0],
      [w, d],
      [0, d],
    ]
    const points = (level) => corners.map(([a, b]) => point(a, b, level))
    const base = points(0),
      top = points(h)
    const poly = (row, name) => `<polygon class="${name}" points="${row.join(' ')}"/>`
    return `<g class="${cls}">${poly(base, 'bottom')}${poly(top, 'top')}
      ${[1, 2].map((j) => poly([base[j], base[j + 1], top[j + 1], top[j]], 'side' + j)).join('')}
      <polyline points="${base[0]} ${top[0]}"/></g>`
  }
  return `<svg viewBox="0 0 340 190" class="stlDiagram" role="img" aria-label="Comparación entre el volumen de impresión y las medidas exteriores del modelo">
    ${box(bed, 'stlBed')}${size ? box(size, 'stlPart') : ''}
  </svg>`
}

function item(title, desc, good) {
  return `<li class="${good ? 'pass' : 'review'}">${i(good ? 'CircleCheck' : 'TriangleAlert', 20)}
    <div><strong>${title}</strong><p>${desc}</p></div></li>`
}

function report(data, bed) {
  const fit = bedPlan(data.size, bed)
  const needsSupport = data.overhang > 0.1
  const headline = data.problem
    ? 'Revisa la malla'
    : !fit.current
      ? 'Ajusta la orientación o la escala'
      : data.inverted || !data.contact || needsSupport
        ? 'Revisa estos puntos antes de imprimir'
        : 'Listo para probar en el laminador'
  const size = data.size.map(format).join(' × ') + ' mm'
  const axes = fit.axes.map(axis => 'XYZ'[axis]).join(' × ')
  const fitText = fit.current
    ? 'Las medidas caben en el volumen útil indicado.'
    : fit.rotated
      ? 'Gira 90° sobre el eje Z para que quepa. Confirma el margen en el laminador.'
      : fit.factor === 1
        ? `Cabe sin reducir. Coloca los ejes originales en el orden ${axes} para obtener ${fit.dimensions.map(format).join(' × ')} mm. Vuelve a comprobar la base y los soportes.`
        : `De los seis órdenes de ejes probados, ${axes} admite la mayor escala. ${fit.percent ? 'Usa como máximo el ' + format(fit.percent) + ' % del tamaño original' : 'La escala necesaria es inferior al 0.01 %'}. Verifica las unidades y el grosor de pared antes de reducir la pieza.`
  const results = [
    item(
      'Malla y volumen',
      data.problem
        ? esc(data.problem)
        : data.inverted
          ? 'La orientación global está invertida. Puedes corregir las caras en una copia.'
          : 'La malla pasa las pruebas de cierre, orientación y volumen.',
      !data.problem && !data.inverted,
    ),
    item('Espacio de impresión', fitText, fit.current),
  ]
  if (!data.problem) {
    results.push(
      item(
        'Contacto con la cama',
        data.contact
          ? `Base plana estimada de ${format(data.contact)} mm². Verifica la primera capa.`
          : 'No se detecta una base plana. Apoya una cara sobre la cama o añade una base.',
        !!data.contact,
      ),
    )
    results.push(
      item(
        'Posibles soportes',
        needsSupport
          ? `Hay ${format(data.overhang)} mm² de caras hacia abajo con más de 45° respecto a la vertical. Revisa los puentes y los soportes.`
          : 'Sin voladizos importantes según la inclinación de las caras en esta orientación.',
        !needsSupport,
      ),
    )
  }
  return `<div class="stlStatus"><small>${data.format} · ${format(data.triangles)} triángulos</small><h2>${headline}</h2></div>
    <div class="stlMetric"><span>Medidas X × Y × Z<b>${size}</b></span>
    ${data.volume ? `<span>Volumen sólido<b>${format(data.volume)} cm³</b></span><span>Superficie<b>${format(data.area)} cm²</b></span>` : ''}</div>
    ${!data.problem ? `<details class="stlChecks" ${fit.current && !data.inverted && data.contact && !needsSupport ? '' : 'open'}>
      <summary>Comprobaciones de impresión</summary><ul>${results.join('')}</ul></details>` : `<ul>${results.join('')}</ul>`}
    <button class="linebtn" data-open>${i('Box')} Abrir en el visor 3D</button>
    <button class="linebtn" data-open-slicer>${i('ArrowUpRight')} Abrir en laminador</button>
    ${data.triangles > 600000 ? '<p class="stlNote">Para cotizar en línea, simplifica una copia a 600 000 triángulos o menos.</p>' : ''}`
}

export function mountStlCheck(root, initialFile) {
  const stored = read('stlBed', defaults)
  const savedEdge = read('stlEdge', 0)
  const initial =
    Array.isArray(stored) &&
    stored.length === 3 &&
    stored.every((n) => Number.isFinite(n) && n >= 1 && n <= 1000)
      ? stored
      : defaults
  root.innerHTML = `<section class="wrap stlCheck">
    <a class="back" href="#apps">${i('ArrowLeft', 16)} Herramientas</a>
    <h1>Revisor de STL</h1><p>Revisa la malla, explora las capas y estima el consumo. Las correcciones se hacen en una copia en tu dispositivo.</p>
    <div class="stlLayout">
      <div class="stlSetup">
        <button class="stlDrop" data-pick>${i('FileUp', 35)}<strong>Elige o arrastra STL, 3MF o ZIP</strong>
        <span>STL binario · 160 MB y 3 millones de triángulos<br>ASCII · 32 MB y 600 000 triángulos<br>3MF · 80 MB &nbsp; ZIP · 180 MB</span></button>
        <input data-file type="file" multiple accept=".stl,.3mf,.zip" hidden>
        <div data-model-sources></div>
        <p data-filename></p>
        <button type="button" class="textbutton" data-switch-plate hidden>${i('Layers',16)} Cambiar placa o pieza</button>
        <fieldset><legend>Volumen útil de tu impresora</legend>
          <p>Escribe las medidas en mm. Ajusta el ejemplo a tu máquina.</p>
          <div class="stlAxes">${units.map((label, j) => `<label>${label}<input type="number" required min="1" max="1000" step="any" value="${initial[j]}"></label>`).join('')}</div>
          <label class="stlEdge">Margen por lado en X e Y (mm)
            <input data-edge type="number" min="0" step="any" required value="${Number.isFinite(savedEdge) && savedEdge >= 0 && savedEdge * 2 < Math.min(initial[0], initial[1]) ? savedEdge : 0}">
          </label>
        </fieldset>
        <div data-sketch></div>
      </div>
      <div class="stlPanel">
        <div class="stlRepair" role="status" hidden></div>
        <div class="stlResults" role="status"></div>
        <div class="stlLayers" hidden></div>
        <p class="stlNote">Se asumen milímetros. La comparación usa seis orientaciones ortogonales. El diagrama, el contacto y los voladizos corresponden a la posición original. Confirma las paredes finas, las intersecciones y los soportes en tu laminador.</p>
      </div>
    </div>
  </section>`
  const q = (selector) => root.querySelector(selector)
  const zone = q('.stlCheck'),
    pick = q('[data-pick]'),
    input = q('[data-file]')
  const results = q('.stlResults'),
    sketch = q('[data-sketch]'),
    filename = q('[data-filename]')
  const axes = [...zone.querySelectorAll('.stlAxes input')]
  const edge = q('[data-edge]')
  const correction = q('.stlRepair')
  const layers = q('.stlLayers')
  let version = 0,
    worker,
    simulation,
    original,
    file,
    data,
    message = ''
  function paint() {
    if (!axes.every((el) => el.validity.valid)) {
      sketch.replaceChildren()
      results.textContent = 'Introduce tres medidas entre 1 y 1 000 mm.'
      return
    }
    let bed
    try {
      bed = usableBed(axes.map(el => el.valueAsNumber), edge.valueAsNumber)
      edge.setAttribute('aria-invalid', 'false')
    } catch (error) {
      edge.setAttribute('aria-invalid', 'true')
      sketch.replaceChildren()
      results.textContent = error.message
      return
    }
    sketch.innerHTML =
      envelope(bed, data?.size) +
      `<p>Volumen útil de ${bed.map(format).join(' × ')} mm${data ? ' · <strong>Medidas del STL</strong>' : ''}</p>`
    if (message) results.textContent = message
    else
      results.innerHTML = data
        ? report(data, bed)
        : `<div class="stlIdle">${i('Scan', 46)}<h2>¿Se puede imprimir?</h2>
      <p>Elige un modelo para comprobar si la malla está cerrada, si cabe en tu impresora y qué zonas podrían necesitar soportes.</p></div>`
  }
  function stop() {
    simulation?.close()
    simulation = null
    worker?.terminate()
    worker = null
  }
  function fail(text) {
    stop()
    correction.hidden = true
    correction.replaceChildren()
    message = text
    paint()
  }
  function repair() {
    correction.hidden = false
    correction.innerHTML = '<strong>Intentando reparar una copia…</strong><p>Comprobando bordes, caras y orientación.</p>'
    worker.postMessage({ action: 'repair' })
  }
  function showCopy(result) {
    const { duplicates, degenerate, patched, reversed } = result.changes
    const details = ['Normales recalculadas',
      result.changes.welded && 'coincidencias de vértices unificadas · ' + result.changes.welded,
      duplicates && 'duplicados eliminados · ' + duplicates,
      degenerate && 'caras sin área eliminadas · ' + degenerate,
      patched && 'triángulo plano reconstruido',
      reversed && 'caras reorientadas · ' + reversed,
    ].filter(Boolean).join(', ')
    const name = original.name.replace(/\.stl$/i, '') + '-reparado.stl'
    file = new File([result.binary], name, { type: 'model/stl' })
    filename.textContent = name
    correction.innerHTML = `<strong>${i('CircleCheck', 19)} Copia reparada y verificada</strong>
      <p>${details}. Se conservaron las medidas exteriores. La copia contiene solo geometría. Revisa el resultado antes de imprimir.</p>
      <button class="btn" data-download>${i('Download', 17)} Descargar copia STL</button>
      <button class="linebtn" data-restore>${i('RotateCcw', 16)} Volver al original</button>`
    q('[data-download]').onclick = () => download(file, name)
    q('[data-restore]').onclick = () => inspect(original, false)
  }
  async function inspect(source, automatic = true) {
    if (!source) return
    stop()
    const ticket = ++version
    original = source
    correction.hidden = true
    correction.replaceChildren()
    data = file = null
    filename.textContent = source.name
    const project=hasProjectChoices(source) && sourceProject(source)
    const switchPlate=q('[data-switch-plate]')
    switchPlate.hidden=!project
    switchPlate.onclick=project ? ()=>sources.localFiles([project]) : null
    if (!/\.stl$/i.test(source.name) || !source.size || source.size > maxBytes)
      return fail('Elige un archivo .stl con contenido y de hasta 160 MB en binario o 32 MB en ASCII.')
    message = 'Revisando la geometría…'
    paint()
    try {
      const bytes = await source.arrayBuffer()
      if (ticket !== version) return
      worker = new Inspector()
      worker.onerror = () => {
        if (ticket === version)
          fail('No se pudo ejecutar el análisis. Recarga la página e intenta de nuevo.')
      }
      worker.onmessage = ({ data: result }) => {
        if (ticket !== version) return
        if (result.action === 'slice') return simulation?.receive(result)
        if (result.action === 'repair' && result.error) {
          correction.innerHTML = `<strong>Se conservó el original</strong><p>${esc(result.error)}</p>`
          return
        }
        if (result.error) return fail(result.error)
        data = result.info
        if (result.action === 'repair') showCopy(result)
        else file = result.binary
          ? new File([result.binary], source.name, { type: 'model/stl' })
          : source
        message = ''
        paint()
        if (data.problem || data.inverted) {
          if (automatic) return repair()
          correction.hidden = false
          correction.innerHTML = `<strong>Archivo original</strong>
            <button class="linebtn" data-repair>${i('RotateCcw', 17)} Reparar una copia</button>`
          q('[data-repair]').onclick = repair
        } else simulation = layerPanel(layers, data, worker)
      }
      worker.postMessage({ action: 'inspect', source: bytes }, [bytes])
    } catch {
      if (ticket === version) fail('No pudimos leer el archivo. Vuelve a elegir el STL.')
    }
  }
  for (const el of [...axes, edge]) {
    el.oninput = paint
    el.onchange = () => {
      if (axes.every(field => field.validity.valid) && edge.getAttribute('aria-invalid') === 'false') {
        store('stlBed', axes.map(field => field.valueAsNumber))
        store('stlEdge', edge.valueAsNumber)
      }
    }
  }
  const sources = mountSources(q('[data-model-sources]'), selected => inspect(selected), { review:true })
  pick.onclick = () => input.click()
  input.onchange = () => {
    if (input.files.length) sources.localFiles(input.files)
    input.value = ''
  }
  zone.ondragover = (event) => {
    event.preventDefault()
    pick.classList.add('drag')
  }
  zone.ondragleave = () => pick.classList.remove('drag')
  zone.ondrop = (event) => {
    event.preventDefault()
    event.stopPropagation()
    pick.classList.remove('drag')
    sources.localFiles(event.dataTransfer.files)
  }
  results.onclick = async (event) => {
    if (file && event.target.closest('[data-open-slicer]')) return openSlicerFile(sourceProject(file) || file)
    const button = event.target.closest('[data-open]')
    if (!button || !file) return
    button.disabled = true
    const ticket = version
    try {
      const { startPrint } = await import('../workshop.js')
      if (ticket === version) startPrint(file)
    } catch {
      if (ticket === version) {
        button.disabled = false
        button.textContent = 'No se pudo abrir. Reintentar'
      }
    }
  }
  initialFile ??= takeReviewFile()
  if (initialFile) sources.localFiles([initialFile],takeBuildItem(initialFile))
  else paint()
  return () => {
    sources.dispose()
    version++
    stop()
  }
}
