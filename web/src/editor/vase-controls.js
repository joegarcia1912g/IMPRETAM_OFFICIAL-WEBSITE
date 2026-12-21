import { $, $$, i } from '../shared/common.js'
import { surfaceDepth } from '../geometry/ceramic-surface.js'

export const clayColors = [
  '#f5eddd',
  '#262933',
  '#db7961',
  '#e7b95a',
  '#85ad90',
  '#22787c',
  '#425c93',
  '#b099ec',
]

// Light a small sample of the actual relief function. Reuse these six bitmaps
// through undo, reset and color changes without extra renderers or downloads.
const samples = new Map()
function swatch(pattern) {
  if (samples.has(pattern)) return samples.get(pattern)
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 180),
    h = (canvas.height = 64)
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(w, h)
  const depth = (x, y) => surfaceDepth(pattern, (x - 0.3 * y) / 95, 0.45 - y / 350, 16)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (depth(x + 1, y) - depth(x - 1, y)) * 4 + (x / w - 0.42)
      const v = (depth(x, y + 1) - depth(x, y - 1)) * 4
      const light = (0.55 - u - v * 0.6) / Math.hypot(1, u, v) - 0.55
      const at = (y * w + x) * 4
      if (light > 0) img.data.fill(255, at, at + 3)
      img.data[at + 3] = Math.abs(light) * 120
    }
  ctx.putImageData(img, 0, 0)
  samples.set(pattern, canvas)
  return canvas
}

export function surfacePicker(el, field, p, change) {
  el.innerHTML = `<div class="finishHeading"><strong>Patrón</strong>
    <button class="textbutton" type="button">${i('Sparkles', 15)} Sorpréndeme</button></div>
    <div class="finishGrid" role="group" aria-label="Patrón del jarrón"></div>`
  const grid = $('.finishGrid', el)
  for (const { value, label } of field.options) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.pattern = value
    button.setAttribute('aria-pressed', String(p.acabado === value))
    button.append(swatch(value), label)
    button.onclick = () => {
      if (value === p.acabado) return
      for (const b of $$('button', grid)) b.setAttribute('aria-pressed', String(b === button))
      change({ acabado: value })
    }
    grid.append(button)
  }
  const choose = (list) => list[Math.floor(Math.random() * list.length)]
  $('.textbutton', el).onclick = () => {
    const choices = field.options.filter((o) => !['liso', p.acabado].includes(o.value))
    change({
      acabado: choose(choices).value,
      canales: choose([12, 16, 20, 24]),
      giro: choose([-100, -55, -25, 0, 40, 75, 120]),
      color: choose(clayColors.filter((c) => c !== p.color)),
    })
  }
}

export function updateVase(fields, p) {
  const grid = $('.finishGrid', fields)
  grid.style.setProperty('--clay', p.color)
  for (const key of ['canales', 'giro', 'relieve'])
    $('[data-field="' + key + '"]', fields).hidden = p.acabado === 'liso'
}
