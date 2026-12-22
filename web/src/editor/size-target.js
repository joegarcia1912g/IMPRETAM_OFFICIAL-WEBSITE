// The box is already rotated and scaled. Scaling it again keeps the three
// axes in proportion regardless of the direction chosen by the user.
export function targetScale(length, percent, target) {
  if (![length, percent, target].every(n => Number.isFinite(n) && n > 0))
    throw Error('Indica una medida positiva en un eje con longitud.')
  const scale = Math.round(percent * target / length * 100) / 100
  if (scale < 5 || scale > 400) {
    const bound = s => +(length * s / percent).toFixed(3)
    throw Error(`Para este eje elige entre ${bound(5)} y ${bound(400)} mm.`)
  }
  return scale
}

export function mountSizeTarget(field, getSize, getPercent, apply) {
  const form = document.createElement('form')
  form.className = 'sizeTarget'
  form.innerHTML = `<label>Medida final
    <select name="axis"><option value="0">Ancho X</option><option value="1">Fondo Y</option><option value="2">Alto Z</option></select></label>
    <label>Milímetros<input name="lengthMM" type="number" required min="0.001" step="any" inputmode="decimal"></label>
    <button class="linebtn" type="submit">Aplicar</button><small role="status"></small>`
  field.append(form)
  const { axis, lengthMM } = form.elements
  const note = form.querySelector('small')
  const measure = () => getSize()?.[Number(axis.value)]
  form.onsubmit = e => {
    e.preventDefault()
    if (form.querySelector('button').disabled) return
    try {
      apply(targetScale(measure(), getPercent(), lengthMM.valueAsNumber))
      lengthMM.value = ''
      sync()
    } catch (error) { note.textContent = error.message }
  }
  function sync() {
    const length = measure()
    form.hidden = !getSize()
    lengthMM.placeholder = length ? String(+length.toFixed(3)) : '0'
    note.textContent = 'Se mantienen las proporciones del modelo.'
  }
  axis.onchange = () => { lengthMM.value = ''; sync() }
  sync()
  return sync
}
