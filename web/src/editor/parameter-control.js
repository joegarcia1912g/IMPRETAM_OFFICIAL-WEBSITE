import { esc, i } from '../shared/common.js'

// Anchor increments at min like an HTML range. Round the result on the
// field's decimal grid rather than accumulating floating point drift.
export function parameterValue({ min, max, step = 1 }, value) {
  const decimals = Math.max(...[min, step].map((n) => String(n).split('.')[1]?.length || 0))
  const ticks = Math.floor((max - min) / step + 1e-8)
  const nearest = Math.round((value - min) / step + 1e-8)
  return +(min + Math.max(0, Math.min(ticks, nearest)) * step).toFixed(decimals)
}

function shortcuts(field) {
  const { key, unit, min, max, step } = field
  let options = []
  if (key === 'escala') options = [50, 75, 100, 150, 200]
  else if (unit === '°') options = [-90, 0, 90, 180]
  else if (key === 'orificio') options = [4, 4.5, 5, 6]
  else if (!unit && step === 1 && max - min <= 4)
    options = Array.from({ length: max - min + 1 }, (_, n) => n + min)
  return options.filter((n) => parameterValue(field, n) === n)
}

export function parameterProgress({ min, max }, value) {
  if (max <= min) return '0%'
  const fraction = Math.min(1, Math.max(0, (value - min) / (max - min)))
  return +(fraction * 100).toFixed(3) + '%'
}

export function mountParameter(el, field, value, id, onChange, { slider = false } = {}) {
  const { min, max, step = 1, unit = '', key } = field
  const name = esc(field.label)
  const suffix = unit === '°' || unit === '%' ? unit : unit ? ' ' + esc(unit) : ''
  const presets = slider ? [] : shortcuts(field)
  const choices = presets.map(
    (n) =>
      `<button type="button" data-value="${n}" ${key === 'escala' ? `data-scale="${n}"` : ''}>${n}${suffix}</button>`,
  )
  el.classList.toggle('parameterSlider', slider)
  el.innerHTML = `
    <div class="parameterLabel">
      <label for="${id}">${name}</label>
      <small id="${id}-limits" title="Paso de ${step}${suffix}">${min} a ${max}${suffix}</small>
    </div>
    <div class="precision">
      <button type="button" aria-label="Reducir ${name}" title="Restar ${step}${suffix}">${i('Minus', 18)}</button>
      <div class="exactValue">
        <input type="number" inputmode="decimal" id="${id}" min="${min}" max="${max}"
          step="${step}" aria-describedby="${id}-limits" autocomplete="off">
        ${unit ? `<label for="${id}" aria-hidden="true">${esc(unit)}</label>` : ''}
      </div>
      <button type="button" aria-label="Aumentar ${name}" title="Sumar ${step}${suffix}">${i('Plus', 18)}</button>
    </div>
    ${slider ? `<input type="range" min="${min}" max="${max}" step="${step}" aria-label="${name}" aria-describedby="${id}-limits">` : ''}
    ${choices.length ? `<div class="parameterPresets" role="group" aria-label="Valores rápidos de ${name}">${choices.join('')}</div>` : ''}`

  const input = el.querySelector('input[type=number]')
  const bar = el.querySelector('input[type=range]')
  const [less, more] = el.querySelectorAll('.precision button')
  const options = el.querySelectorAll('[data-value]')
  let current = value
  function display() {
    input.value = current
    if (bar) {
      bar.value = current
      bar.style.setProperty('--pct', parameterProgress(field, current))
      bar.setAttribute('aria-valuetext', [current, unit].join(' ').trim())
    }
    less.disabled = current <= min
    more.disabled = current >= parameterValue(field, max)
    for (const option of options) {
      option.setAttribute('aria-pressed', String(+option.dataset.value === current))
    }
  }

  function commit() {
    const previous = current
    if (Number.isFinite(input.valueAsNumber)) current = parameterValue(field, input.valueAsNumber)
    display()
    if (current !== previous) onChange(current)
  }
  function choose(n) {
    input.value = parameterValue(field, n)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }
  less.onclick = () => choose(current - step)
  more.onclick = () => choose(current + step)
  if (bar) {
    bar.oninput = () => {
      input.value = bar.value
      commit()
    }
  }
  for (const option of options) option.onclick = () => choose(+option.dataset.value)
  input.onchange = commit
  input.onblur = commit
  input.onkeydown = (event) => {
    const { key } = event
    if (key === 'Escape' || key === 'Enter') {
      event.preventDefault()
      if (key === 'Escape') display()
      input.blur()
      return
    }
    const direction = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[key]
    if (!direction) return
    event.preventDefault()
    const base = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : current
    choose(base + direction * step)
  }
  display()
}
