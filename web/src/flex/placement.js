import { i, esc, toast } from '../shared/common.js'
import { anchors } from './extras.js'

const xy = (el, [x, y]) => {
  el.style.left = x + 'px'
  el.style.top = y + 'px'
}
const rad = Math.PI / 180
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const wrap = (n) => (n > 180 ? n - 360 : n < -180 ? n + 360 : n)
export const limbNames = ['Brazo izq.', 'Brazo der.', 'Pierna izq.', 'Pierna der.']
export function handles(p, bounds, old) {
  if (!bounds) return []
  if (p.mode === 'buddy')
    return anchors(bounds, p).map((a, k) => ({
      ...a,
      z: a.height || 4,
      name: limbNames[k],
      symbol: ['BI', 'BD', 'PI', 'PD'][k],
    }))
  if (p.mode !== 'joints') return []
  const { min, max } = bounds
  return p.positions.map((t, k) => {
    const q = p.jointEdits?.[k] || {}
    const last = old?.pivots?.[k]
    return {
      x: min[0] + (max[0] - min[0]) * t,
      y: q.y ?? last?.[1] ?? 0,
      z: last?.[2] ?? 5,
      angle: q.angle || 0,
      radius: q.radius ?? p.radius,
      symbol: k + 1,
      name: 'Bisagra ' + (k + 1),
    }
  })
}
export function placementUI({ pins, stage, view, read, focus, preview, commit, cancel, tap }) {
  let gesture = null,
    origin = null,
    flip = 1
  const guide = document.createElement('div')
  guide.id = 'fxguide'
  guide.innerHTML = `<div class="fxcut"></div><button id="fxrotate" aria-label="Girar con el dedo" title="Arrastra para girar">${i('RotateCcw', 17)}</button><span></span>`
  stage.insertBefore(guide, pins)
  const line = guide.firstChild,
    knob = guide.querySelector('button'),
    label = guide.lastChild
  function redraw() {
    const { items, selected, isJoint, invalid } = read()
    const h = items[selected]
    guide.hidden = !h || h.enabled === false
    pins.classList.toggle('bad', invalid)
    guide.classList.toggle('bad', invalid)
    if (!items.length) return
    for (let j = 0; j < items.length; j++) {
      const a = items[j],
        pin = pins.children[j]
      if (!pin) continue
      pin.hidden = a.enabled === false
      xy(pin, view.project([a.x, a.y, a.z]))
      pin.setAttribute('aria-pressed', j === selected)
    }
    if (guide.hidden) return
    const [x, y] = view.project([h.x, h.y, h.z])
    const r = (h.angle + (isJoint ? 90 : 0)) * rad
    const [u, v] = view.project([h.x + Math.cos(r), h.y + Math.sin(r), h.z])
    const a = Math.atan2(v - y, u - x)
    const s = Math.min(92, stage.clientHeight * 0.2)
    const offset = (d, f = 1) => [x + d * f * Math.cos(a), y + d * f * Math.sin(a)]
    if (!gesture) {
      const [u, v] = offset(s)
      flip = u < 22 || u > stage.clientWidth - 50 || v < 55 || v > stage.clientHeight - 50 ? -1 : 1
    }
    xy(line, [x, y])
    line.style.transform = `translate(-50%,-50%) rotate(${a}rad)`
    line.style.width = 2 * (s + 12) + 'px'
    xy(knob, offset(s, flip))
    label.textContent = h.angle + '°'
    const [dx, dy] = offset(s, flip)
    xy(label, [clamp(dx + (dx > stage.clientWidth - 85 ? -42 : 42), 25, stage.clientWidth - 26), dy])
  }
  function render() {
    if (gesture) return
    const { items } = read()
    pins.innerHTML = items
      .map(
        (h, k) =>
          `<button data-pin="${k}" aria-label="${esc(h.name)}" title="Arrastra para mover" type="button">${h.symbol}</button>`,
      )
      .join('')
    if (items.length) redraw()
    else guide.hidden = true
  }
  // Invert the projected XY basis. Angles and movement stay in model space,
  // independent of zoom, camera tilt, device pixel ratio and CSS layout.
  function local(clientX, clientY, z) {
    if (!read().items.length && !stage.querySelector('.canvas:not([hidden])')) return null
    const box = stage.getBoundingClientRect()
    const [cx, cy] = view.project([0, 0, z])
    const [ax, ay] = view.project([1, 0, z])
    const [bx, by] = view.project([0, 1, z])
    const u = clientX - box.left - cx,
      v = clientY - box.top - cy
    const det = (ax - cx) * (by - cy) - (ay - cy) * (bx - cx)
    if (Math.abs(det) < 0.01) return null
    return [(u * (by - cy) - v * (bx - cx)) / det, (v * (ax - cx) - u * (ay - cy)) / det]
  }
  function start(e) {
    if (gesture || e.button !== 0) return
    const pin = e.target.closest('[data-pin]')
    const rotate = e.target.closest('#fxrotate')
    if (!pin && !rotate) return
    e.preventDefault()
    e.stopPropagation()
    const k = pin ? Number(pin.dataset.pin) : read().selected
    const h = read().items[k]
    if (!h) return
    const point = local(e.clientX, e.clientY, h.z)
    if (!point) return toast('Elige Plano para editar desde arriba.')
    gesture = {
      k,
      id: e.pointerId,
      start: [e.clientX, e.clientY],
      point,
      h,
      rotate: !!rotate,
      changed: false,
    }
    stage.setPointerCapture(e.pointerId)
    stage.classList.add('fxdrag')
    focus(k)
    redraw()
  }
  stage.addEventListener('pointerdown', start)
  stage.addEventListener('pointermove', (e) => {
    if (!gesture || gesture.id !== e.pointerId) return
    const { h, point, start, rotate, k } = gesture
    if (!gesture.changed && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 3) return
    const at = local(e.clientX, e.clientY, h.z)
    if (!at) return
    gesture.changed = true
    const change = rotate
      ? {
          angle: wrap(
            Math.round(Math.atan2((at[1] - h.y) * flip, (at[0] - h.x) * flip) / rad) -
              (read().isJoint ? 90 : 0),
          ),
        }
      : { x: h.x + at[0] - point[0], y: h.y + at[1] - point[1] }
    preview(k, change)
    redraw()
  })
  function end(e) {
    if (!gesture || gesture.id !== e.pointerId) return
    const { changed } = gesture
    gesture = null
    stage.classList.remove('fxdrag')
    if (changed && e.type === 'pointercancel') cancel()
    else if (changed) commit()
    else render()
  }
  stage.addEventListener('pointerup', end)
  stage.addEventListener('pointercancel', end)
  pins.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pin]')
    if (e.detail === 0 && b) focus(+b.dataset.pin)
  })
  const target = stage.querySelector('.canvas canvas')
  target.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) {
      origin = null
      return
    }
    origin = [e.clientX, e.clientY, e.pointerId]
  })
  target.addEventListener('pointercancel', () => (origin = null))
  target.addEventListener('pointerup', (e) => {
    if (
      !origin ||
      origin[2] !== e.pointerId ||
      Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) > 6
    )
      return
    origin = null
    tap(e, local(e.clientX, e.clientY, 0))
  })
  return { redraw, render, dragging: () => !!gesture }
}
