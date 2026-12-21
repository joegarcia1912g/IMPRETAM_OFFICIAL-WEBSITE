import { fontFiles } from '../geometry/text-models.js'
import { esc } from '../shared/common.js'
let loaded
function prepare() {
  if (loaded) return
  loaded = true
  if (!window.FontFace) return
  for (const [name, url] of Object.entries(fontFiles)) {
    const face = new FontFace('tag_' + name, 'url("' + url + '")')
    document.fonts.add(face)
    face.load().catch(() => {})
  }
}
export function fontPicker(el, field, p, onPick) {
  prepare()
  el.innerHTML = `<div class="fontLabel">Tipografía <span></span></div>
 <div class="fontOptions" role="group" aria-label="Tipografía">${field.options.map((o) => `<button type="button" aria-label="${esc(o.label)}" data-font="${o.value}" title="${esc(o.label)}"><b style="font-family:tag_${o.value},sans-serif"></b><small>${esc(o.label)}</small></button>`).join('')}</div>`
  const buttons = Array.from(el.querySelectorAll('[data-font]'))
  function show() {
    const text = (p.texto || 'Aa').trim() || 'Aa'
    el.querySelector('.fontLabel span').textContent =
      field.options.find((o) => o.value === p.fuente)?.label ?? ''
    for (const b of buttons) {
      b.setAttribute('aria-pressed', b.dataset.font === p.fuente)
      const sample = b.querySelector('b')
      sample.textContent = text
      sample.style.fontSize = Math.max(14, Math.min(23, Math.floor(155 / text.length))) + 'px'
    }
  }
  for (const b of buttons)
    b.onclick = () => {
      p.fuente = b.dataset.font
      show()
      onPick()
    }
  show()
  return show
}
