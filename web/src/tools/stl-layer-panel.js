import { i } from '../shared/common.js'
import { layerMidpoint, estimatePrint } from './stl-layers.js'

const number = n => n.toLocaleString('es-MX', { maximumFractionDigits: 3 })
function duration(minutes) {
  const hours = Math.floor(minutes / 60)
  return [hours && number(hours) + ' h', minutes % 60 && minutes % 60 + ' min'].filter(Boolean).join(' ')
}

// Paint the planar cross-section using the even-odd rule, including cutouts.
// The fixed raster budget is independent of the STL dimensions and zoom.
function render(canvas, [width, depth], edges) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  // The two axes share one resolution cap so CSS cannot stretch a circular cut.
  const scale = Math.min(2, 1200 / canvas.clientWidth, 560 / canvas.clientHeight)
  const w = Math.max(1, Math.round(canvas.clientWidth * scale))
  const h = Math.max(1, Math.round(canvas.clientHeight * scale))
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  ctx.clearRect(0, 0, w, h)
  if (!edges.length) {
    ctx.fillStyle = '#cbd9ed'
    ctx.font = '25px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('Capa sin material', w / 2, h / 2)
    return
  }
  const k = Math.min(w / width, h / depth) * 0.8
  const ox = (w - width * k) / 2, oy = (h + depth * k) / 2
  const mask = new Uint8Array(w * h)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#9bffed'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let j = 0; j < edges.length; j += 4) {
    const x0 = ox + edges[j] * k, y0 = oy - edges[j + 1] * k
    const x1 = ox + edges[j + 2] * k, y1 = oy - edges[j + 3] * k
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    // For very large cross-sections draw outlines only.
    if (edges.length > 60000) {
      if ((j + 4) % 16384 === 0) {
        ctx.stroke()
        ctx.beginPath()
      }
      continue
    }
    for (let y = Math.ceil(Math.min(y0, y1)); y < Math.max(y0, y1); y++)
      mask[y * w + Math.round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0))] ^= 1
  }
  if (edges.length <= 60000) {
    const fill = ctx.createLinearGradient(0, 0, w, h)
    fill.addColorStop(0, '#65deff64')
    fill.addColorStop(1, '#31dfafaa')
    ctx.fillStyle = fill
    for (let y = 0; y < h; y++) {
      let start = -1
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue
        if (start < 0) start = x
        else {
          ctx.fillRect(start, y, x - start, 1)
          start = -1
        }
      }
    }
  }
  ctx.stroke()
}

export function layerPanel(host, info, worker) {
  host.innerHTML = `<div class="stlLayerHead"><h2>${i('Layers', 20)} Simulación por capas</h2>
    <small>Vista superior · XY</small></div>
    <div class="stlSlice">
      <canvas role="img" aria-label="Sección horizontal del STL"></canvas>
      <div><span data-count></span><span data-z></span></div>
    </div>
    <div class="stlTransport">
      <button data-play aria-label="Reproducir capas">${i('Play')}</button>
      <button data-back aria-label="Capa anterior">${i('ChevronLeft')}</button>
      <input type="range" min="1" step="1" aria-label="Capa mostrada">
      <button data-next aria-label="Capa siguiente">${i('ChevronRight')}</button>
    </div>
    <div class="stlPrediction">
      <span>Material estimado<b data-mass></b></span>
      <span>Tiempo de extrusión<b data-time></b></span>
    </div>
    <details><summary>${i('Settings2', 17)} Perfil de impresión <span data-profile></span></summary>
      <div class="stlSettings">
        <label>Altura de capa (mm)<input name="height" type="number" required min="0.08" max="0.32" step="0.01" value="0.2"></label>
        <label>Relleno (%)<input name="infill" type="number" required min="0" max="100" step="1" value="20"></label>
        <label>Densidad (g/cm³)<input name="density" type="number" required min="0.1" max="10" step="0.01" value="1.24"></label>
        <label>Velocidad (mm/s)<input name="speed" type="number" required min="1" max="500" step="1" value="60"></label>
      </div>
      <p>Ejemplo para PLA de 1.75 mm. Piel de 0.9 mm, línea de 0.45 mm y flujo máximo de 12 mm³/s. Ajusta la densidad según tu bobina.</p>
    </details>
    <p data-layer-note>Cortes a media capa. El relleno afecta el cálculo de consumo. Confirma tiempos y trayectorias en el laminador. Se excluyen soportes, viajes y calentamiento.</p>`
  host.hidden = false
  const find = selector => host.querySelector(selector)
  const play = find('[data-play]'), slider = find('[type=range]'), canvas = find('canvas')
  const fields = [...host.querySelectorAll('input[type=number]')]
  const back = find('[data-back]'), forward = find('[data-next]')
  let estimate, height, active = false, busy = false, timer, ticket = 0, lastEdges
  const watch = new ResizeObserver(() => {
    if (lastEdges) render(canvas, info.size, lastEdges)
  })
  watch.observe(canvas)
  function pause() {
    active = false
    clearTimeout(timer)
    play.innerHTML = i('Play')
    play.setAttribute('aria-label', 'Reproducir capas')
  }
  function draw() {
    if (!estimate) return
    const layer = slider.valueAsNumber
    back.disabled = layer <= 1
    forward.disabled = layer >= estimate.layers
    if (busy) return
    busy = true
    const z = layerMidpoint(height, layer, info.size[2])
    worker.postMessage({ action: 'slice', z, ticket })
  }
  function seek(index) {
    slider.value = String(index)
    ticket++
    draw()
  }
  function receive(reply) {
    busy = false
    if (!estimate) return
    if (reply.ticket !== ticket) return draw()
    if (reply.error) {
      pause()
      find('[data-count]').textContent = 'No se pudo calcular el corte.'
      return
    }
    const layer = slider.valueAsNumber
    lastEdges = reply.edges
    render(canvas, info.size, lastEdges)
    find('[data-count]').textContent = 'Capa ' + number(layer) + ' de ' + number(estimate.layers)
    find('[data-z]').textContent = 'Z ' + number(layerMidpoint(height, layer, info.size[2])) + ' mm'
    if (active && layer === estimate.layers) pause()
    if (active) timer = setTimeout(() => seek(layer + 1), 85)
  }
  function profile() {
    pause()
    const previousZ = height && slider.valueAsNumber * height
    const valid = fields.every(field => field.validity.valid)
    slider.disabled = play.disabled = back.disabled = forward.disabled = !valid
    if (!valid) {
      estimate = null
      find('[data-profile]').textContent = 'Revisa los valores'
      find('[data-time]').textContent = find('[data-mass]').textContent = '—'
      return
    }
    const values = Object.fromEntries(fields.map(f => [f.name, f.valueAsNumber]))
    height = values.height
    estimate = estimatePrint(info, values)
    slider.max = String(estimate.layers)
    play.disabled = estimate.layers === 1
    find('[data-mass]').textContent = number(estimate.grams) + ' g · ' + number(estimate.meters) + ' m'
    find('[data-time]').textContent = duration(estimate.minutes)
    find('[data-profile]').textContent = number(height) + ' mm · ' + values.infill + ' %'
    seek(previousZ ? Math.round(previousZ / height) : 1)
  }
  for (const field of fields) field.oninput = profile
  slider.oninput = () => { pause(); seek(slider.valueAsNumber) }
  back.onclick = () => { pause(); seek(slider.valueAsNumber - 1) }
  forward.onclick = () => { pause(); seek(slider.valueAsNumber + 1) }
  play.onclick = () => {
    if (active) return pause()
    active = true
    play.innerHTML = i('Pause')
    play.setAttribute('aria-label', 'Pausar capas')
    seek(slider.valueAsNumber === estimate.layers ? 1 : slider.valueAsNumber + 1)
  }
  document.addEventListener('visibilitychange', pause)
  profile()
  return { receive, close() {
    pause()
    watch.disconnect()
    document.removeEventListener('visibilitychange', pause)
    host.replaceChildren()
    host.hidden = true
  } }
}
