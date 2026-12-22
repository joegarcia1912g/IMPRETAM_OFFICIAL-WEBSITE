import { $, $$, i } from '../shared/common.js'
import { readPixels } from '../engines/svg-to-3d/input.js'
import { clickerPreview } from './clicker-preview.js'
import './model-guides.css'

export function clickerGuide(view, onSize) {
  const visual = $('.visual')
  visual.classList.add('clickerView')
  const options = document.createElement('div')
  options.className = 'assemblyModes'
  options.innerHTML = `<div role="group" aria-label="Vista del clicker">
    <button type="button" data-assembly="ready">Armado</button>
    <button type="button" data-assembly="parts">Montaje</button>
    <button type="button" data-assembly="print">Para imprimir</button></div>`
  visual.prepend(options)
  const info = $('.instructions', visual)
  info.className = 'assemblyInfo'
  info.innerHTML = `<button type="button" class="linebtn" id="tryKey">${i('MousePointer2', 16)} Probar tecla</button><span></span>`
  const action = $('#tryKey', info)
  const buttons = $$('[data-assembly]', options)
  let mode = 'ready',
    model,
    parameters,
    keys = [],
    frame,
    index = 0
  function stop() {
    cancelAnimationFrame(frame)
    for (const key of keys) key.mesh.position.z = key.rest
    frame = 0
  }
  function show(source, p) {
    stop()
    model = source
    parameters = { ...p }
    const preview = clickerPreview(model, parameters, mode)
    keys = preview.keys
    const count = model.children.length - 1
    const quantity = count === 1 ? 'un interruptor mecánico' : count + ' interruptores mecánicos'
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.assembly === mode))
    action.hidden = mode !== 'ready'
    $('span', info).textContent = {
      ready: `Personaliza la base y ${count === 1 ? 'el botón' : 'los botones'}. Necesitas ${quantity} tipo MX, de venta por separado.`,
      parts:
        'De abajo hacia arriba, coloca la base, encaja el interruptor y presiona la tecla sobre el vástago en cruz.',
      print:
        'Se descargan la base y las teclas en posición de impresión. Al terminar, voltéalas para el montaje.',
    }[mode]
    view.show(preview.display, (size) =>
      onSize(mode === 'parts' ? preview.size : size, preview.size, mode),
    )
  }
  for (const button of buttons)
    button.onclick = () => {
      if (!model || mode === button.dataset.assembly) return
      mode = button.dataset.assembly
      show(model, parameters)
      view.reset(mode === 'print' ? 'top' : 'iso')
    }
  action.onclick = () => {
    if (!keys.length || mode !== 'ready') return
    stop()
    const { mesh, rest } = keys[index++ % keys.length],
      start = performance.now()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const move = (t) => {
      const u = Math.max(0, Math.min(1, (t - start) / 330))
      mesh.position.z = rest - 2.8 * (reduced ? Number(u < 1) : Math.sin(Math.PI * u))
      view.draw()
      if (u < 1) frame = requestAnimationFrame(move)
    }
    frame = requestAnimationFrame(move)
  }
  return { show, stop }
}

export function artworkGuide(el, value) {
  const guide = document.createElement('div')
  guide.className = 'artGuide'
  guide.innerHTML = `<span>${value ? 'Tu dibujo' : 'Diseño de ejemplo'}</span><div class="artColors"></div><small></small>`
  el.append(guide)
  if (value) {
    const { width, height, rgba } = readPixels(value)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d').putImageData(new ImageData(rgba, width, height), 0, 0)
    canvas.setAttribute('aria-label', 'Imagen original')
    $('.uploader svg', el)?.replaceWith(canvas)
  }
}

export function updateArtwork(model, p) {
  const row = $('.artGuide')
  const inks = model.userData.palette
  if (!row || !inks) return
  const colors = $('.artColors', row)
  colors.replaceChildren()
  const values = [
    p.fondo,
    ...inks.map((ink, index) => (p.paleta === 'manual' ? p['tono' + index] : ink)),
  ]
  for (const [index, color] of values.entries()) {
    const button = document.createElement('button')
    button.type = 'button'
    button.style.backgroundColor = color
    button.title = (index ? 'Color ' + index : 'Base') + ' · ' + color
    button.setAttribute('aria-label', 'Cambiar ' + button.title)
    button.onclick = () => {
      if (index && p.paleta !== 'manual') {
        const mode = $('#f-paleta')
        mode.value = 'manual'
        mode.dispatchEvent(new Event('input'))
      }
      const target = index ? $('#f-tono' + (index - 1)) : $('#f-fondo')
      target.closest('.field').scrollIntoView({ block: 'center' })
      target.focus({ preventScroll: true })
      target.click()
    }
    colors.append(button)
  }
  const { vector, reduced, fallback } = model.userData
  const resolution = $('#f-resolucion')?.closest('.field')
  if (resolution) resolution.hidden = !!vector
  const mode = vector
    ? 'Trazado vectorial. Los huecos muestran la capa inferior o la base. ' +
      (reduced ? 'Se agruparon colores similares. ' : '')
    : fallback
      ? 'Se usaron píxeles. Para mantener las curvas, vuelve a cargar un SVG sencillo con rellenos opacos y sin trazos. '
      : p.trazado ? 'Trazado por píxeles. ' : ''
  row.classList.toggle('artFallback', !!fallback)
  $('small', row).textContent =
    mode + (p.recorte && p.recorte !== 'conservar' && p.arte
      ? model.userData.removedPixels
        ? 'Fondo retirado del relieve. '
        : 'No se encontró un fondo uniforme. '
      : '') + 'Elige un color para cambiarlo. El primero es la base.'
}

export function cubeGuide(el, view) {
  $('input', el).placeholder = 'Ej. LUNA2026'
  const wrap = document.createElement('div')
  wrap.className = 'cubeLegend'
  wrap.innerHTML = `<div aria-hidden="true">${'<span></span>'.repeat(8)}</div><div>Una letra por bloque, de izquierda a derecha. Los espacios admiten símbolos. <button class="textbutton" type="button">Ver desde arriba ${i('ArrowRight', 14)}</button></div>`
  el.append(wrap)
  $('button', wrap).onclick = () => view.reset('top')
}

export function updateCube(p) {
  const mark = { corazon: '♥', estrella: '★', puntos: '⠿', liso: '·' }[p.patron]
  const letters = Array.from(
    p.texto.toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, (c) => c.normalize('NFD')[0]),
  )
  $$('.cubeLegend span').forEach((e, n) => {
    e.textContent = letters[n]?.trim() || mark
  })
  const field = $('[data-field="profundidad"]')
  if (field) field.hidden = !p.texto.trim() && p.patron === 'liso'
}
