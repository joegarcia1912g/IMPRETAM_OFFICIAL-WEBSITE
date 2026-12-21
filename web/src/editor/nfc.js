import { $, $$, i } from '../shared/common.js'
import './nfc.css'
const nfcIcon = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 15q3-3 0-6m4 9q6-6 0-12m4 15q9-9 0-18m5 19q10-10 0-20"/></svg>`
const mm = (n) => Number(n.toFixed(2)) + ' mm'
export function pocketMessage(tag) {
  if (!tag) return ''
  if (!tag.valid) return tag.reason
  const h = mm(tag.to - tag.from)
  return (
    'Hueco de Ø ' +
    mm(2 * tag.r) +
    ' × ' +
    h +
    '. ' +
    (tag.internal
      ? 'En tu laminador, pausa antes de cerrar el hueco a Z = ' +
        mm(tag.to) +
        '. Inserta el tag sin que sobresalga y reanuda la impresión.'
      : 'Pega el tag en el reverso después de imprimir.')
  )
}
function box(key, label, min, max, step = 0.1) {
  return `<label>${label}<span><input type="number" data-nfc="${key}" step="${step}" min="${min}" max="${max}" aria-label="${label}" inputmode="decimal">mm</span></label>`
}
export function tagPanel(view, state, refresh) {
  const panel = $('#tagPanel'),
    stage = $('.stage'),
    canvas = $('.canvas canvas')
  const hint = $('.instructions')
  const original = hint.innerHTML
  const stamp = document.createElement('button')
  stamp.className = 'tagStamp'
  stamp.type = 'button'
  stamp.setAttribute('aria-label', 'Mover tag NFC')
  stamp.title = 'Arrastra para cambiar de posición'
  stamp.innerHTML = `<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="49" class="nfcDisc"/><g stroke="currentColor" stroke-width="1.25">${[45, 42, 39, 36, 33, 30].map((r) => `<circle cx="50" cy="50" r="${r}"/>`).join('')}<path d="M50 80v-5m-5 7v-7"/><rect x="41" y="70" width="13" height="6" rx="1" fill="currentColor"/></g><path d="M38 36q12-11 24 0M42 40q8-8 16 0M46 44q4-4 8 0" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><text x="50" y="60" font-size="15" font-weight="750" fill="currentColor" text-anchor="middle">NFC</text></svg>`
  stamp.hidden = true
  stage.insertBefore(stamp, $('.vtop'))
  const message = document.createElement('div')
  message.className = 'nfcStatus'
  message.setAttribute('role', 'status')
  const guides = document.createElement('div')
  guides.className = 'nfcGuides'
  guides.setAttribute('aria-hidden','true')
  stage.insertBefore(guides,stamp)
  const actions = document.createElement('div')
  actions.className = 'nfcPlanActions'
  actions.innerHTML = `<button id="centerOnModel" type="button">${i('Scan',16)} Centrar</button>
    <button id="inspectPocket" type="button">Ver hueco</button>
    <button id="exitPocket" type="button">${i('Box',16)} Ver 3D</button>`
  stage.append(message, actions)
  panel.innerHTML = `<div class="tagSwitch">
  <label>${nfcIcon}<span>Incluir etiqueta NFC</span><input type="checkbox" role="switch" id="nfcOn" aria-controls="tagSettings"></label></div>
 <p class="tagIntro">El hueco se incluye en la descarga. La etiqueta física se cobra y se programa por separado.</p>
 <section id="tagSettings">
 <div class="tagMode"><button data-fit="interno">Dentro de la pieza</button><button data-fit="adhesivo">Pegar atrás</button></div>
 <h3>Diámetro de la etiqueta</h3>
 <div class="tagSizes">${[20,25,30].map(n=>`<button type="button" data-diameter="${n}">Ø ${n} mm</button>`).join('')}</div>
 <div class="tagFields">${box('nfcDiametro', 'Otro diámetro', 8, 40, 0.1)}${box('nfcFondo', 'Profundidad', 0.2, 4)}${box('nfcHolgura', 'Holgura lateral', 0, 1, 0.05)}</div>
 <div class="positionTitle"><h3>Posición del NFC</h3><button id="tagCenter" type="button" class="textbutton">${i('Scan',16)} Centrar</button></div>
 <p class="tagIntro">Arrastra el círculo o toca la pieza. Las flechas lo mueven 0.5 mm desde su posición actual.</p>
 <div class="tagNudge" role="group" aria-label="Mover NFC medio milímetro">
 ${[['left','Izquierda','←'],['up','Arriba','↑'],['down','Abajo','↓'],['right','Derecha','→']].map(([key,label,arrow])=>`<button type="button" data-nudge="${key}" title="${label}" aria-label="Mover NFC · ${label}">${arrow}</button>`).join('')}
 </div>
 <div class="tagFields coords">${box('nfcX', 'X desde el centro', -160, 160, 0.01)}${box('nfcY', 'Y desde el centro', -160, 160, 0.01)}</div>
 <label class="nfcCheck"><input type="checkbox" id="spread"> Ampliar la base si hace falta</label>
 <p id="pocketHelp" aria-live="polite"></p>
 <div class="tagActions"><button type="button" id="moveTag" class="btn"></button><button id="showTag" class="linebtn"></button></div>
 <div id="pauseNote"><label>Altura de capa <select id="tagLayer">${[0.08,0.12,0.16,0.20].map(n=>`<option value="${n}" ${n===0.2?'selected':''}>${n.toFixed(2)} mm</option>`).join('')}</select></label><p></p></div>
 </section>`
  let editing = !!state().nfc,
    ghost = true,
    tag = null,
    drag = null
  const toggle = $('#nfcOn')
  const byKey = (k) => $('[data-nfc="' + k + '"]', panel)
  const offset = (value, center) => +(value - center).toFixed(2)
  function sync() {
    const p = state()
    toggle.checked = !!p.nfc
    panel.classList.toggle('tagActive', !!p.nfc)
    $('#tagSettings').hidden = !p.nfc
    for (const b of $$('[data-diameter]', panel)) b.setAttribute('aria-pressed',String(+b.dataset.diameter===p.nfcDiametro))
    $('#spread').checked = p.nfcBase
    for (const e of $$('[data-fit]', panel)) e.setAttribute('aria-pressed', p.nfcTipo === e.dataset.fit)
    for (const input of $$('[data-nfc]', panel)) {
      if (document.activeElement === input) continue
      const k = input.dataset.nfc
      if (k === 'nfcX') input.value = tag ? offset(tag.x, tag.centerX) : 0
      else if (k === 'nfcY') input.value = tag ? offset(tag.y, tag.centerY) : 0
      else input.value = p[k]
    }
    $('#moveTag').innerHTML = editing ? i('Box', 16) + ' Ver frente' : i('Move', 16) + ' Colocar NFC'
    $('#showTag').textContent = ghost ? 'Ver hueco' : 'Mostrar tag'
    $('#showTag').hidden = !editing || p.nfcTipo === 'interno'
    if (p.nfcTipo === 'interno') ghost = true
    $('#inspectPocket').hidden = p.nfcTipo === 'interno'
    $('#inspectPocket').disabled = !tag?.valid
    $('#inspectPocket').textContent = ghost ? 'Ver hueco' : 'Ver etiqueta'
    $('#showTag').disabled = !tag?.valid
    $('#pocketHelp').textContent = tag
      ? (tag.valid && tag.adjusted ? 'Se ajustó el centro para respetar el borde y la argolla. ' : '') + pocketMessage(tag) + (tag.valid && tag.expanded ? ' La base se amplió para rodear el tag.' : '')
      : ''
    $('#pocketHelp').classList.toggle('bad', !!tag && !tag.valid)
    $('#pauseNote').hidden = !tag?.valid || !tag.internal
    if (tag?.valid && tag.internal) {
      const height = Number($('#tagLayer').value)
      const layers = (tag.to - 0.2) / height
      const aligned = Math.abs(layers-Math.round(layers))<0.0001
      $('#pauseNote p').textContent = (aligned
        ? 'Con primera capa de 0.20 mm, revisa la pausa antes de la capa '+(Math.round(layers)+2)+'. '
        : 'El cierre queda entre capas con la primera a 0.20 mm. Ajusta la profundidad en el laminador. ')+
        'Comprueba la primera capa que cubre el hueco. La pausa se agrega manualmente.'
    }
    stage.classList.toggle('tagging', editing)
    hint.innerHTML = editing
      ? i('Hand', 16) + ' Arrastra el tag o toca el reverso para colocarlo.'
      : original
    message.classList.toggle('bad', !!tag && !tag.valid)
    message.textContent =
      p.nfc && tag && !tag.valid
        ? tag.reason
        : editing
          ? p.nfcTipo === 'interno'
            ? 'Vista interior · NFC'
            : !ghost && tag
              ? 'Hueco Ø ' + mm(2 * tag.r)
              : tag?.adjusted ? 'Centro ajustado' : 'Reverso'
          : ''
    redraw()
  }
  function aim(mode) {
    drag = null
    editing = mode === 'back' && !!state().nfc
    view.setPlan(editing, true)
    view.reset(editing ? 'back' : mode === 'back' ? 'iso' : mode)
    sync()
  }
  function activate(on) {
    state().nfc = on
    tag = null
    ghost = true
    aim(on ? 'back' : 'iso')
    refresh(0)
    if (on && innerWidth > 790) $('#fields').scrollTop = panel.closest('.keyStep').offsetTop
  }
  function redraw() {
    stamp.hidden = !editing || !tag
    guides.hidden = stamp.hidden || !drag
    actions.hidden = stamp.hidden
    const recess = !ghost && tag?.valid && !tag?.internal
    stamp.classList.toggle('recess', !!recess)
    stamp.setAttribute('aria-label', recess ? 'Mover hueco NFC' : 'Mover tag NFC')
    if (stamp.hidden) return
    const x = drag?.x ?? tag.x,
      y = drag?.y ?? tag.y
    const [cx, cy] = view.project([x, y, 0]),
      [u, v] = view.project([x + (recess ? tag.r : state().nfcDiametro / 2), y, 0])
    const d = 2 * Math.hypot(u - cx, v - cy)
    Object.assign(stamp.style, { left: cx + 'px', top: cy + 'px', width: d + 'px', height: d + 'px' })
    stamp.classList.toggle('conflict', !tag.valid && !drag)
    if (drag) {
      message.classList.remove('bad')
      const [mx, my] = view.project([tag.centerX,tag.centerY,0])
      guides.style.setProperty('--cx', mx + 'px')
      guides.style.setProperty('--cy', my + 'px')
      guides.classList.toggle('xLocked', x === tag.centerX)
      guides.classList.toggle('yLocked', y === tag.centerY)
      message.textContent = x === tag.centerX && y === tag.centerY
        ? 'Centrado' : 'X ' + offset(x,tag.centerX) + ' · Y ' + offset(y,tag.centerY)
    }
  }
  function cursor(e) {
    const b = canvas.getBoundingClientRect()
    const [a, c] = view.project([0, 0, 0]),
      [u] = view.project([1, 0, 0]),
      [, v] = view.project([0, 1, 0])
    if (!tag || Math.min(Math.abs(u - a), Math.abs(v - c)) < 0.01) return null
    return [(e.clientX - b.left - a) / (u - a), (e.clientY - b.top - c) / (v - c)]
  }
  function move(x, y, snap = false) {
    const [x1, x2, y1, y2] = tag.limits
    const clamp = (v, low, high) =>
      +Math.max(-160, Math.min(160, Math.max(low - tag.r, Math.min(high + tag.r, v)))).toFixed(2)
    const tolerance = snap ? Math.min(1.5, 6 * state().nfcDiametro / Math.max(stamp.offsetWidth, 1)) : 0
    return {
      x: Math.abs(x - tag.centerX) <= tolerance ? tag.centerX : clamp(x, x1, x2),
      y: Math.abs(y - tag.centerY) <= tolerance ? tag.centerY : clamp(y, y1, y2),
    }
  }
  function place({ x, y }) {
    const p = state()
    p.nfcX = x
    p.nfcY = y
    tag = { ...tag, x, y }
    ghost = true
    sync()
    refresh(0)
  }
  // A drag keeps the initial grab point under the finger. A tap on the
  // canvas places the centre directly. Both use the locked rear-view plane.
  function start(e) {
    if (!editing || !tag) return
    if (!e.isPrimary) return cancelDrag()
    if (e.button !== 0 || e.ctrlKey || e.shiftKey) return
    const at = cursor(e)
    if (!at) return
    const grab = e.currentTarget === stamp
    const [left, right, top, bottom] = tag.limits
    if (!grab && (at[0] < left - tag.r || at[0] > right + tag.r ||
        at[1] < top - tag.r || at[1] > bottom + tag.r)) return
    e.preventDefault()
    drag = { id: e.pointerId, anchor: at, grab, startX: tag.x, startY: tag.y, x: tag.x, y: tag.y }
    if (grab) stamp.focus({ preventScroll: true })
    e.currentTarget.setPointerCapture(e.pointerId)
    if (!grab) preview(e)
    else redraw()
  }
  function preview(e) {
    if (!drag || drag.id !== e.pointerId) return
    const pos = cursor(e)
    if (!pos) return
    const [x,y] = drag.grab
      ? [drag.startX + pos[0] - drag.anchor[0], drag.startY + pos[1] - drag.anchor[1]]
      : pos
    Object.assign(drag, move(x, y, !e.altKey))
    byKey('nfcX').value = offset(drag.x, tag.centerX)
    byKey('nfcY').value = offset(drag.y, tag.centerY)
    redraw()
  }
  function cancelDrag() {
    if (!drag) return
    drag = null
    sync()
  }
  function finish(e) {
    if (!drag || e.pointerId !== drag.id) return
    preview(e)
    const point = drag
    drag = null
    if (point.grab && point.x === point.startX && point.y === point.startY) return sync()
    place(point)
  }
  for (const surface of [stamp, canvas]) {
    surface.addEventListener('pointerdown',start)
    surface.addEventListener('pointermove',preview)
    surface.addEventListener('pointerup',finish)
    surface.addEventListener('pointercancel',cancelDrag)
    surface.addEventListener('lostpointercapture',cancelDrag)
  }
  const directions = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
  function nudge(direction, by) {
    if (!tag) return
    if (!editing) aim('back')
    const [dx,dy] = directions[direction]
    place(move(tag.x + dx * by, tag.y + dy * by))
  }
  for (const button of $$('[data-nudge]', panel))
    button.onclick = () => nudge(button.dataset.nudge, 0.5)
  stamp.onkeydown = (e) => {
    if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return
    e.preventDefault()
    nudge(e.key.slice(5).toLowerCase(), e.shiftKey ? 1 : 0.1)
  }
  toggle.onchange = () => activate(toggle.checked)
  function switchFace() {
    ghost = true
    aim(editing ? 'iso' : 'back')
  }
  $('#tagLayer').onchange = sync
  for (const b of $$('[data-diameter]',panel)) b.onclick=()=>{
    state().nfcDiametro=+b.dataset.diameter
    ghost=true
    if (!editing) aim('back')
    sync()
    refresh(0)
  }
  $('#moveTag').onclick = switchFace
  $('#exitPocket').onclick = switchFace
  const center = $('#centerOnModel')
  // Mobile browsers sometimes swallow the first click after a long drag.
  // Commit a short touch on release, retaining native click for keyboard/mouse.
  let touch, lastTouch = -Infinity
  center.onpointerdown = (e) => {
    touch = e.isPrimary && e.pointerType === 'touch' ? e : null
  }
  center.onpointercancel = () => { touch = null }
  center.onpointerup = (e) => {
    const down = touch
    touch = null
    if (down?.pointerId !== e.pointerId ||
        Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 10) return
    lastTouch = e.timeStamp
    $('#tagCenter').click()
  }
  center.onclick = (e) => {
    if (e.detail && e.timeStamp - lastTouch < 500) return
    $('#tagCenter').click()
  }
  $('#inspectPocket').onclick = () => $('#showTag').click()
  $('#showTag').onclick = () => {
    ghost = !ghost
    sync()
  }
  $('#tagCenter').onclick = () => {
    state().nfcX = null
    state().nfcY = null
    ghost = true
    aim('back')
    refresh(0)
  }
  for (const button of $$('[data-fit]', panel))
    button.onclick = () => {
      state().nfcTipo = button.dataset.fit
      ghost = true
      if (!editing) aim('back')
      refresh(0)
    }
  $('#spread').onchange = (e) => {
    state().nfcBase = e.target.checked
    refresh(0)
  }
  for (const input of $$('[data-nfc]', panel)) {
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        input.blur()
      }
    }
    input.onchange = () => {
      if (!Number.isFinite(input.valueAsNumber)) {
        input.blur()
        sync()
        return
      }
      const k = input.dataset.nfc
      if (tag && (k === 'nfcX' || k === 'nfcY')) {
        if (!editing) aim('back')
        const x = k === 'nfcX' ? input.valueAsNumber + tag.centerX : tag.x
        const y = k === 'nfcY' ? input.valueAsNumber + tag.centerY : tag.y
        const point = move(x, y)
        input.value = k === 'nfcX' ? offset(point.x,tag.centerX) : offset(point.y,tag.centerY)
        place(point)
        return
      }
      const v = +Math.min(+input.max, Math.max(+input.min, input.valueAsNumber)).toFixed(2)
      state()[k] = v
      input.value = v
      if (!editing) aim('back')
      refresh(0)
    }
  }
  view.setOverlay(redraw)
  if (editing) aim('back')
  else sync()
  return {
    aim,
    reveal: () => {
      if (editing) aim('iso')
    },
    fit: () => aim(editing ? 'back' : 'iso'),
    update(model) {
      if (editing && !tag) {
        view.setPlan(true, true)
        view.reset('back')
      }
      tag = model.userData.nfc || null
      if (!tag && editing) return aim('iso')
      sync()
    },
    reset() {
      tag = null
      $('#tagLayer').value='0.2'
      ghost = true
      aim(state().nfc ? 'back' : 'iso')
    },
  }
}
