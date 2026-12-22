import { orderPrint } from '../shop/print-order.js'
import { placementUI, handles, wrap, clamp } from './placement.js'
import Motor from './worker.js?worker'
import { $, $$, i, esc, modal, toast, store, jump } from '../shared/common.js'
import { saved } from '../editor/editor.js'
import { takeProject, openProject, projectOptions, packProject } from '../editor/project-file.js'
import { createProjectAutosave } from '../editor/project-autosave.js'
import { viewer } from '../editor/viewer.js'
import { exportOptions } from '../export/export-options.js'
import { makeModel, paint, neutral, pose } from './model.js'
import { settings, shell, first, second, third, labels, modes } from './controls.js'
import './flex.css'
import './placement.css'

const checkFile = (f) => {
  if (!f || !/\.(stl|3mf|obj)$/i.test(f.name)) return 'Elige un archivo STL, 3MF u OBJ.'
  if (!f.size) return 'El archivo está vacío. Vuelve a exportar la pieza.'
  if (f.size > 24000000) return 'El archivo supera los 24 MB. Reduce el detalle de la malla.'
}

// Single-use transfer between local editors. Never put file data into a URL.
let incomingFile
export function openInFlexi(file) {
  const problem = checkFile(file)
  if (problem) {
    toast(problem)
    return false
  }
  incomingFile = file
  jump('#crear/flexi')
  return true
}

const originalAxis = (mode) => (mode === 'joints' ? 'x' : 'z')

export function flex(root, uid, logo) {
  const imported = takeProject('flexi', uid)
  const incoming = imported?.source || incomingFile
  incomingFile = null
  let row = saved().find((x) => x.uid === uid && x.id === 'flexi')
  let p = { ...settings(uid === 'buddy' ? 'buddy' : 'joints'), ...row?.p, ...imported?.p }
  let file = null,
    step = 0,
    index = 0,
    raw = false,
    placing = false,
    plane = false,
    grid = true,
    dead = false,
    full = false
  let live,
    data,
    worker,
    timer,
    timeout,
    rev = 0,
    playing = false,
    phase = 0,
    frame = 0,
    time = 0,
    strength = 90
  let bounds,
    info = null,
    prior = null,
    problem = '',
    pending = 0,
    dragFrom,
    sliderFrom,
    starting = false,
    inspecting = null
  const historyStack = [],
    redo = []
  const title = () => p.filename?.replace(/\.(stl|3mf|obj)$/i, '') || labels[p.sample]
  const projectName = () => row?.name || title()
  const projectState = () => ({ id: 'flexi', p: structuredClone(p), source: file, name: projectName() })
  let latest
  const auto = createProjectAutosave({
    name: projectName,
    snapshot: () => latest && packProject(latest),
    canSave: () => !!latest,
  })
  function recordProject() {
    if (!ready()) return
    const current = projectState()
    if (!latest || JSON.stringify(current.p) !== JSON.stringify(latest.p) || latest.name !== current.name) {
      if (latest || (file && !imported) || historyStack.length) auto.changed()
      latest = current
    }
  }
  function mountProjectOptions() {
    projectOptions(projectState)
  }
  const joints = () => p.mode === 'joints'
  const direct = () => joints() || p.mode === 'buddy'
  const multi = () => info?.bodies > 1 && p.body === -1
  const empty = () => joints() && !p.positions.length
  const editable = () => step === 1 && direct() && !multi()
  const ready = () => !!data && !problem && !raw && !empty() && !multi() && !starting
  const items = () => (multi() ? [] : handles(p, bounds, prior))
  const snapshot = () => ({ p: structuredClone(p), index })
  function remember(s = snapshot()) {
    if (historyStack.length === 30) historyStack.shift()
    historyStack.push(s)
    redo.length = 0
  }
  function restore(s) {
    p = s.p
    index = s.index
    placing = empty() ? 'add' : false
    raw = false
    panel()
    refresh(0)
  }
  function undo(forward = false) {
    const from = forward ? redo : historyStack,
      to = forward ? historyStack : redo
    if (!from.length || dragFrom) return
    to.push(snapshot())
    restore(from.pop())
  }
  document.body.classList.add('fxopen')
  root.innerHTML = shell(logo)
  const el = (s) => $(s, root)
  const backup = document.createElement('div')
  el('.fxhead').after(backup)
  auto.mount(backup)
  const canvas = el('.canvas'),
    view = viewer(canvas, 'flexi'),
    stage = el('.fxview'),
    fields = el('#fxfields')
  const wait = el('#fxwait'),
    error = el('#fxerror'),
    status = el('#fxstatus'),
    pins = el('#fxpins')
  const board = document.createElement('canvas')
  board.className = 'fxboard'
  stage.prepend(board)
  const ctx = board.getContext('2d')
  function reset() {
    view.setPlan(plane)
    view.reset(plane ? 'top' : joints() ? 'flat' : p.mode === 'buddy' ? 'buddy' : 'iso')
  }
  const edit = placementUI({
    pins,
    stage,
    view,
    read: () => ({
      items: editable() ? items() : [],
      selected: index,
      isJoint: joints(),
      invalid: !!problem,
    }),
    focus(k) {
      index = k
      placing = false
      panel()
    },
    preview(k, delta) {
      if (!dragFrom) {
        dragFrom = snapshot()
        kill()
        rev++
        data = null
        wait.textContent = ''
        buttons()
      }
      patch(k, delta)
      displayCurrent()
    },
    commit() {
      if (!dragFrom) return
      remember(dragFrom)
      dragFrom = null
      apply()
    },
    cancel() {
      if (dragFrom) {
        const before = dragFrom
        dragFrom = null
        restore(before)
      }
    },
    tap,
  })
  function patch(k, delta) {
    const { min, max } = bounds
    const v = { ...delta }
    if ('angle' in v) v.angle = +wrap(+v.angle.toFixed(1)).toFixed(1)
    if ('x' in v) v.x = clamp(+v.x.toFixed(2), min[0], max[0])
    if ('y' in v) v.y = clamp(+v.y.toFixed(2), min[1], max[1])
    if (joints()) {
      if ('x' in v) {
        p.positions[k] = (v.x - min[0]) / (max[0] - min[0])
        delete v.x
      }
      p.jointEdits[k] = { y: prior?.pivots?.[k]?.[1], ...p.jointEdits[k], ...v }
      p.auto = false
    } else p.limbs[k] = { ...p.limbs[k], ...v }
  }
  function displayCurrent() {
    const h = items()[index]
    if (!h) return
    for (const e of $$('[data-exact]', fields)) e.value = +h[e.dataset.exact].toFixed(2)
    const sweep = el('[data-range=orient]')
    if (sweep) {
      sweep.value = h.angle
      sweep.style.setProperty('--pct', (100 * (h.angle + 180)) / 360 + '%')
    }
    for (const e of $$('[data-deg]', fields)) e.setAttribute('aria-pressed', +e.dataset.deg === h.angle)
  }
  function apply() {
    raw = false
    placing = empty() ? 'add' : false
    panel()
    refresh(0)
  }
  function addAt([x, y]) {
    if (p.positions.length >= 16) return toast('El límite es de 16 bisagras.')
    remember()
    index = p.positions.length
    p.positions.push(0)
    patch(index, { x, y, angle: 0 })
    apply()
  }
  function tap(e, point) {
    if (step === 2 || !live || !bounds) return
    if (multi()) {
      const body = view.pick(e, true)
      if (body != null) selectBody(body)
      return
    }
    if (!direct()) return
    const hit = view.pick(e)
    const at = plane ? point : hit
    if (
      !at ||
      (!hit &&
        (!plane ||
          !joints() ||
          empty() ||
          at[0] < bounds.min[0] ||
          at[0] > bounds.max[0] ||
          at[1] < bounds.min[1] ||
          at[1] > bounds.max[1]))
    ) {
      if (placing || empty()) toast('Toca la pieza para elegir el centro.')
      return
    }
    if (step === 0) {
      if (!joints()) return go(1)
      step = 1
      el('.fxscroll').scrollTop = 0
    }
    if (placing === 'move' || !joints()) {
      remember()
      patch(index, { x: at[0], y: at[1], enabled: true })
      apply()
    } else addAt(at)
  }
  function overlay() {
    if (!live) return
    if (grid) {
      const w = stage.clientWidth,
        h = stage.clientHeight,
        r = Math.min(2, window.devicePixelRatio || 1)
      if (board.width !== Math.round(w * r) || board.height !== Math.round(h * r)) {
        board.width = Math.round(w * r)
        board.height = Math.round(h * r)
      }
      ctx.setTransform(r, 0, 0, r, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const scale = Math.max(1, Math.ceil((data?.actual.max[0] || 50) / 130))
      const stride = 10 * scale,
        end = 12 * stride
      const line = (x, y, u, v) => {
        ctx.moveTo(...view.project([x, y, -0.15]))
        ctx.lineTo(...view.project([u, v, -0.15]))
      }
      ctx.beginPath()
      for (let k = -12; k <= 12; k++) {
        line(k * stride, -end, k * stride, end)
        line(-end, k * stride, end, k * stride)
      }
      ctx.strokeStyle = document.documentElement.classList.contains('dark') ? '#8b94ad55' : '#98a7bd94'
      ctx.lineWidth = 0.85
      ctx.stroke()
    }

    edit.redraw()
  }
  view.setOverlay(overlay)
  function markers() {
    edit.render()
    view.draw()
  }
  function buttons() {
    el('#fxBuy').disabled = el('#export').disabled = el('#save').disabled = !ready()
    el('#next').disabled = (step > 0 && !ready() && !raw) || multi()
    el('#quick').disabled = step === 2 ? !ready() : !ready() && !direct()
    el('#quick').innerHTML =
      step === 2
        ? i(playing ? 'Pause' : 'Play', 16) + (playing ? ' Pausar' : ' Reproducir')
        : step === 0 && direct()
          ? i('Move', 16) + ' Editar'
          : i('Play', 16) + ' Vista previa'
    if (step === 1 && !ready()) el('#quick').disabled = true
    if (el('#play')) el('#play').innerHTML = el('#quick').innerHTML
    for (const b of $$('[data-view]', stage))
      b.setAttribute('aria-pressed', +b.dataset.view === (step === 2 ? 2 : plane ? 0 : 1))
    el('#fxgrid').setAttribute('aria-pressed', grid)
    stage.classList.toggle('placing', editable() && (placing || joints()))
    const toolbar = el('#fxeditbar')
    toolbar.innerHTML =
      step === 2 || !direct() || multi()
        ? ''
        : `
   ${joints() ? `<button id="addHere" aria-label="Añadir bisagra en el modelo" aria-pressed="${placing === 'add'}">${i('Plus', 16)} Bisagra</button>` : ''}
   ${step === 1 ? `<button id="undo" title="Deshacer" aria-label="Deshacer" ${historyStack.length ? '' : 'disabled'}>${i('RotateCcw', 16)}</button><button id="redo" title="Rehacer" aria-label="Rehacer" ${redo.length ? '' : 'disabled'}>${i('RotateCcw', 16)}</button>` : ''}`
    const note = el('#fxfeedback')
    note.classList.toggle('bad', !!problem)
    note.textContent = problem
      ? problem
      : multi()
        ? 'Elige un cuerpo del conjunto'
        : editable()
          ? placing === 'move'
            ? 'Toca la nueva posición'
            : empty() || placing === 'add'
              ? 'Toca la pieza para añadir una bisagra'
              : joints()
                ? 'Toca para añadir · Arrastra para mover'
                : 'Arrastra un punto para moverlo'
          : ''
    if (el('#next') && step === 1)
      el('#next').innerHTML = raw
        ? 'Aplicar cambios ' + i('ArrowRight', 16)
        : 'Probar movimiento ' + i('ArrowRight', 16)
  }
  function panel() {
    el('.fxsteps').innerHTML = ['Estilo', direct() ? 'Uniones' : 'Ajustes', 'Prueba']
      .map(
        (label, j) =>
          `<button data-step="${j}" aria-pressed="${step === j}"><b>${j + 1}</b>${label}</button>`,
      )
      .join('')
    el('.fxhead h2').textContent = [
      'Elige un estilo',
      joints() ? 'Coloca las bisagras' : modes[p.mode][0] + ' · ajustes',
      'Prueba el movimiento',
    ][step]
    fields.innerHTML =
      step === 0
        ? first(p, info)
        : step === 1
          ? second(p, index, placing, items(), bounds, info)
          : third(p, strength)
    if (el('[data-check=raw]')) el('[data-check=raw]').checked = raw
    el('#prev').disabled = step === 0
    el('#next').innerHTML =
      step === 2
        ? i('Download', 17) + ' Exportar'
        : (step === 0 ? (direct() ? 'Ajustar uniones' : 'Personalizar') : 'Probar movimiento') +
          i('ArrowRight', 16)
    buttons()
    markers()
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    playing = false
  }
  function rest() {
    stop()
    phase = 0
    if (live && data && !raw) pose(live, data, p, 0, 0)
    view.draw()
    buttons()
  }
  function animate(t) {
    if (!playing || dead || !ready()) return
    if (t - time > 32) {
      phase += Math.min(70, t - time) * 0.0025
      time = t
      pose(live, data, p, phase, strength)
      view.draw()
    }
    frame = requestAnimationFrame(animate)
  }
  function play() {
    if (!ready()) return
    if (playing) stop()
    else {
      playing = true
      time = performance.now()
      frame = requestAnimationFrame(animate)
    }
    buttons()
  }

  function go(n, top = n === 1 && direct()) {
    if (n === 2 && !ready()) {
      if (raw) {
        raw = false
        panel()
        refresh(0)
        return
      }
      toast(
        problem ||
          (empty()
            ? 'Toca la pieza para colocar la primera bisagra.'
            : 'Espera a que se genere el modelo.'),
      )
      return
    }
    rest()
    step = n
    placing = empty() ? 'add' : false
    plane = top
    if (raw && step !== 1) {
      raw = false
      refresh(0)
    }
    panel()
    el('.fxscroll').scrollTop = 0
    reset()
    if (n === 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) play()
    if (innerWidth <= 800) window.scrollTo({ top: 0 })
  }
  function kill() {
    clearTimeout(timer)
    clearTimeout(timeout)
    worker?.terminate()
    worker = null
  }
  function fail(msg) {
    kill()
    data = null
    wait.textContent = ''
    problem = error.textContent = msg
    status.textContent = ''
    stage.classList.add('invalid')
    el('#fxsize').textContent = live ? 'Vista anterior' : 'Revisa los ajustes'
    buttons()
    markers()
  }
  function success(result, refit, isRaw) {
    kill()
    if (result.error) return fail(result.error)
    const wasMulti = multi(),
      firstLoad = !bounds
    const changed = p.positions.some((x, j) => x !== result.positions[j])
    const resized = bounds && result.actual.max.some((x, j) => x !== bounds.max[j])
    p.positions = result.positions
    info = { bodies: result.bodies, bodySizes: result.bodySizes }
    data = result
    live = makeModel(data, p)
    bounds = result.actual
    if (!isRaw) prior = { pivots: result.pivots }
    const dimensions = view.show(live)
    canvas.hidden = false
    el('#fxsize').textContent = dimensions
    wait.textContent = ''
    stage.classList.remove('invalid')
    if (refit) reset()
    const n = data.meshes.length
    status.innerHTML = `<div class="fxsummary">${i('BadgeCheck', 17)} ${isRaw ? (multi() ? n + ' cuerpos' : 'Modelo sin cortes') : n + ' ' + (n === 1 ? 'pieza' : 'piezas')}${!isRaw && isFinite(data.gap) ? ' · ' + data.gap.toFixed(2) + ' mm de separación mínima' : ''}</div>${data.warnings.map((t) => `<p class="fxsub">${esc(t)}</p>`).join('')}`
    if (starting) {
      starting = false
      panel()
      if (!multi() && !empty() && !raw) {
        refresh(0, true)
        return
      }
    }
    if (firstLoad || changed || wasMulti !== multi() || (step === 1 && resized)) panel()
    recordProject()
    if (data.radii && step === 1)
      status.innerHTML += `<p class="fxsub">Diámetros de los pasadores en mm · ${data.radii.map((r) => (2 * r).toFixed(1)).join(' / ')}</p>`
    markers()
    buttons()
  }
  function refresh(delay = 160, refit = false) {
    cancelInspection()
    stop()
    kill()
    data = null
    problem = ''
    buttons()
    markers()
    error.textContent = ''
    status.textContent = ''
    if (p.filename && !file)
      return fail('Vuelve a elegir ' + p.filename + ' para aplicar tus ajustes guardados.')
    const ticket = ++rev
    const isRaw = !!(raw || empty() || multi() || starting)
    wait.textContent = 'Calculando…'
    el('#fxsize').textContent = live ? 'Actualizando medidas…' : ''
    timer = setTimeout(() => {
      try {
        worker = new Motor()
        worker.onerror = (e) => {
          if (ticket === rev && !dead)
            fail('No se pudo iniciar el motor 3D. Recarga la página en Chrome, Safari o Edge.')
        }
        worker.onmessage = (e) => {
          if (dead || ticket !== rev) return
          try {
            success(e.data, refit, isRaw)
          } catch (err) {
            console.error(err)
            fail('No se pudo mostrar el modelo. Reduce la complejidad del archivo.')
          }
        }
        timeout = setTimeout(
          () => {
            if (!dead && ticket === rev)
              fail('El cálculo superó 60 segundos. Simplifica la malla o reduce las uniones.')
          },
          60000,
        )
        worker.postMessage({ params: { ...p, raw: isRaw }, file })
      } catch (e) {
        fail('No se pudo iniciar el motor de geometría. Prueba en otro navegador.')
      }
    }, delay)
  }
  function begin(editNow = false, preview = null) {
    pending++
    step = editNow ? 1 : 0
    historyStack.length = redo.length = 0
    starting = !!file
    index = 0
    raw = false
    dragFrom = sliderFrom = null
    placing = empty() ? 'add' : false
    plane = editNow && direct()
    info = prior = bounds = null
    canvas.hidden = true
    if (preview) {
      rev++
      kill()
      stop()
      problem = error.textContent = ''
      success(preview, true, true)
    } else {
      panel()
      refresh(0, true)
    }
    el('.fxscroll').scrollTop = 0
    if (innerWidth <= 800) window.scrollTo({ top: 0 })
  }
  function load(mode, sample, keep = false) {
    const prev = p
    if (!keep) {
      auto.reset()
      latest = null
      file = null
    }
    p = settings(mode, sample)
    if (keep && prev.filename) {
      Object.assign(p, {
        filename: prev.filename,
        body: prev.body,
        scale: prev.scale,
        axis: prev.mode === mode ? prev.axis : originalAxis(mode),
        flip: prev.mode === mode && prev.flip,
        trim: prev.trim,
        positions: [],
      })
    }
    begin(!!file && direct())
  }
  function selectBody(body) {
    p.body = body
    p.positions = []
    p.jointEdits = []
    p.limbs = []
    begin(body >= 0 && direct())
  }
  function cancelInspection() {
    if (!inspecting) return
    clearTimeout(inspecting.timer)
    inspecting.motor?.terminate()
    inspecting = null
    wait.textContent = ''
    el('.fx').removeAttribute('aria-busy')
  }
  function importError(msg) {
    if (dead) return
    cancelInspection()
    if (!live && !data && !worker && !timer) refresh(0, true)
    const d = modal(
      'No se pudo abrir el modelo',
      `<p>${esc(msg)}</p><div class="end"><button class="btn" id="pickAnother">${i('FileUp', 17)} Elegir otro archivo</button></div>`,
    )
    $('#pickAnother', d).onclick = () => {
      d.close()
      el('#fxfile').click()
    }
  }
  // Validate before replacing the current model, edits or undo history.
  async function upload(f) {
    if (!f) return
    if (/\.impretam$/i.test(f.name)) return openProject(f)
    cancelInspection()
    const msg = checkFile(f)
    if (msg) return importError(msg)
    const task = ++pending
    const job = (inspecting = {})
    el('.fx').setAttribute('aria-busy', 'true')
    wait.textContent = 'Abriendo modelo…'
    try {
      const bytes = await f.arrayBuffer()
      if (dead || task !== pending || inspecting !== job) return
      const reopening = !file && p.filename === f.name
      const next = reopening
        ? p
        : { ...settings(p.mode), axis: originalAxis(p.mode), filename: f.name, positions: [] }
      job.motor = new Motor()
      job.timer = setTimeout(
        () =>
          importError(
            'El modelo tardó más de un minuto en abrirse. Simplifica la malla antes de intentarlo otra vez.',
          ),
        60000,
      )
      job.motor.onerror = () => {
        if (inspecting === job)
          importError('No se pudo leer la malla. Verifica el formato o reduce el detalle.')
      }
      job.motor.onmessage = ({ data: preview }) => {
        if (dead || inspecting !== job) return
        cancelInspection()
        if (task !== pending) return
        if (preview.error) return importError(preview.error)
        if (full) expand()
        if (latest) auto.reset()
        latest = null
        file = bytes
        p = next
        if (!reopening) row = null
        try {
          begin(direct(), preview)
        } catch {
          fail('No se pudo mostrar el modelo. Reduce la complejidad del archivo.')
        }
      }
      job.motor.postMessage({ params: { ...next, raw: true }, file: bytes })
    } catch {
      if (inspecting === job)
        importError('No se pudo leer el archivo. Intenta guardarlo primero en tu dispositivo.')
    }
  }
  const target = el('.canvas canvas')
  function expand() {
    full = !full
    stage.classList.toggle('full', full)
    el('#full').innerHTML = i(full ? 'Minimize' : 'Maximize')
    document.body.classList.toggle('enlarged', full)
  }

  const key = (e) => {
    if (e.key === 'Escape' && full) expand()
    if (!editable() || e.target.closest('input,textarea,dialog,select')) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      undo(e.shiftKey)
    }
    if (e.key === 'Delete' && joints() && !empty()) removeJoint()
  }
  function removeJoint() {
    remember()
    p.positions.splice(index, 1)
    p.jointEdits.splice(index, 1)
    index = Math.max(0, Math.min(index, p.positions.length - 1))
    p.auto = false
    prior = null
    apply()
  }
  function setManual(change) {
    if (!items()[index]) return
    remember()
    patch(index, change)
    apply()
  }
  document.addEventListener('keydown', key)
  el('.fx').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    const d = b.dataset
    if (d.step != null) return go(+d.step)
    if (d.mode) return load(d.mode, undefined, true)
    if (d.sample) return load(p.mode, d.sample)
    if (d.joint != null) {
      index = Number(d.joint)
      placing = false
      return panel()
    }
    if (d.deg != null) return setManual({ angle: +d.deg })
    if (d.nudge != null) return setManual({ angle: items()[index].angle + Number(d.nudge) })
    if (d.view != null) {
      if (+d.view === 2) return go(2)
      if (step === 2 || (direct() && step === 0)) return go(1, +d.view === 0)
      plane = +d.view === 0
      reset()
      buttons()
      return
    }
    if (d.angle) {
      plane = d.angle === 'top'
      view.setPlan(plane)
      if (d.angle === 'iso') reset()
      else view.reset(d.angle)
      return buttons()
    }
    switch (b.id) {
      case 'quick':
        return step === 2 ? play() : go(step === 0 && direct() ? 1 : 2)
      case 'next':
        return step === 2 ? exportModel() : go(step + 1)
      case 'prev':
        return go(step - 1)
      case 'save':
        return save()
      case 'fxBuy':
        return (
          ready() &&
          orderPrint(neutral(live), {
            name: row?.name || title() + ' · ' + modes[p.mode][0],
            kind: 'flexi',
          })
        )
      case 'export':
        return exportModel()
      case 'upload':
      case 'openModel':
      case 'replaceFile':
        return el('#fxfile').click()
      case 'reset':
        return load(p.mode, p.sample, !!file)
      case 'fxgrid':
        grid = !grid
        board.hidden = !grid
        view.draw()
        return buttons()
      case 'fit':
        reset()
        return buttons()
      case 'plus':
        return view.zoom(1.2)
      case 'minus':
        return view.zoom(1 / 1.2)
      case 'full':
        return expand()
      case 'play':
        return play()
      case 'neutral':
        return rest()
      case 'undo':
        return undo()
      case 'redo':
        return undo(true)
      case 'place':
        placing = placing === 'move' ? false : 'move'
        return panel()
      case 'fromZero':
        go(1)
        // falls through to clear the current setup
      case 'wipe':
        remember()
        p.positions = []
        p.jointEdits = []
        prior = null
        index = 0
        plane = true
        reset()
        return apply()
      case 'remove':
        return removeJoint()
      case 'add':
      case 'addHere':
        if (step !== 1) go(1)
        else if (!plane) {
          plane = true
          reset()
        }
        placing = 'add'
        return panel()
      case 'centerCut':
        return addAt([0, 0])
    }
  }
  function scaleTo(value) {
    const ratio = value / p.scale
    for (const edit of [...p.jointEdits, ...p.limbs])
      if (edit) for (const key of ['x', 'y', 'height']) if (edit[key] != null) edit[key] *= ratio
    p.scale = value
  }
  fields.oninput = (e) => {
    const t = e.target,
      k = t.dataset.range
    if (t.dataset.color != null) {
      p.colors[+t.dataset.color] = t.value
      paint(live, p)
      view.draw()
      recordProject()
      return
    }
    if (!k) return
    const v = Number(t.value)
    t.style.setProperty('--pct', (100 * (v - t.min)) / (t.max - t.min) + '%')
    $('output', t.parentNode).textContent = v + t.dataset.unit
    if (k === 'strength') {
      strength = v
      if (ready()) {
        pose(live, data, p, phase || 1, strength)
        view.draw()
      }
      return
    }
    if (!sliderFrom) {
      sliderFrom = snapshot()
      remember(sliderFrom)
    }
    const prop = { orient: 'angle', pin: 'radius', shoulder: 'height', leg: 'links' }[k]
    if (prop) {
      patch(index, { [prop]: v })
      displayCurrent()
      raw = false
      if (el('[data-check=raw]')) el('[data-check=raw]').checked = false
    } else {
      if (k === 'scale') {
        scaleTo(v)
        if (el('#fxscale')) el('#fxscale').value = v
      } else p[k] = v
    }
    refresh(240)
  }
  fields.onkeydown = (e) => {
    if (e.key === 'Enter' && (e.target.dataset.exact || e.target.id === 'fxscale')) {
      e.preventDefault()
      e.target.blur()
    }
  }
  fields.onchange = (e) => {
    const t = e.target,
      k = t.dataset.check
    if (t.dataset.exact) {
      const v = t.valueAsNumber
      if (!Number.isFinite(v)) return displayCurrent()
      return setManual({ [t.dataset.exact]: clamp(v, +t.min, +t.max) })
    }
    if (t.dataset.range) {
      sliderFrom = null
      return
    }
    if (t.id === 'fxscale') {
      if (!Number.isFinite(t.valueAsNumber) || !t.validity.valid) {
        t.value = p.scale
        return toast('Escribe un porcentaje entre 0.1 y 10 000 con un decimal.')
      }
      remember()
      scaleTo(t.valueAsNumber)
      panel()
      refresh(0)
      return
    }
    if (t.id === 'bodyChoice') return selectBody(+t.value)
    if (k === 'limb') return setManual({ enabled: t.checked })
    if (t.id === 'fxaxis') {
      remember()
      p.axis = t.value
    } else if (k === 'raw') raw = t.checked
    else if (k) {
      remember()
      p[k] = t.checked
    } else return
    refresh(0)
  }
  // Some mobile pickers hide OBJ and 3MF when filtering by extension. Validate
  // the selected file locally instead of relying on MIME type registration.
  if (matchMedia('(pointer: coarse)').matches) el('#fxfile').removeAttribute('accept')
  else el('#fxfile').accept += ',.impretam'
  el('#fxfile').onchange = (e) => {
    upload(e.target.files[0])
    e.target.value = ''
  }
  const drop = el('.fxdrop')
  const flexRoot = el('.fx')
  flexRoot.ondragover = (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    drop.hidden = false
  }
  flexRoot.ondragleave = (e) => {
    if (!flexRoot.contains(e.relatedTarget)) drop.hidden = true
  }
  flexRoot.ondrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    drop.hidden = true
    if (e.dataTransfer.files?.length > 1) return importError('Elige un solo archivo a la vez.')
    upload(e.dataTransfer.files?.[0])
  }
  function save() {
    if (!ready()) return
    const d = modal(
      'Guardar diseño',
      `<form id="storeForm"><label class="saveLabel">Nombre del proyecto<input id="dn" value="${esc(row?.name || title() + ' · ' + modes[p.mode][0])}" maxlength="65" required></label><p>Se guardará en Mis diseños en este navegador. ${file ? 'Al reabrirlo, selecciona otra vez tu archivo original.' : ''}</p><div class="end">${row ? '<button class="linebtn" value="copy">Guardar copia</button>' : ''}<button class="btn">Guardar</button></div></form>`,
    )
    $('#dn').select()
    $('#storeForm').onsubmit = (e) => {
      e.preventDefault()
      const name = $('#dn').value.trim()
      if (!name) return
      const c = document.createElement('canvas')
      c.width = 376
      c.height = 250
      const s = Math.min(c.width / target.width, c.height / target.height)
      c.getContext('2d').drawImage(
        target,
        (c.width - target.width * s) / 2,
        (c.height - target.height * s) / 2,
        target.width * s,
        target.height * s,
      )
      const obj = {
        id: 'flexi',
        uid: e.submitter?.value === 'copy' ? String(Date.now()) : row?.uid || String(Date.now()),
        name,
        p: structuredClone(p),
        pic: c.toDataURL('image/webp', 0.8),
      }
      if (!store('designs', [obj, ...saved().filter((x) => x.uid !== obj.uid)]))
        return toast('No hay suficiente espacio en este navegador.')
      if (e.submitter?.value === 'copy') auto.reset()
      row = obj
      latest = projectState()
      auto.changed()
      d.close()
      toast('Guardado en Mis diseños')
      try {
        history.replaceState(null, '', '#crear/flexi/' + obj.uid)
      } catch {}
    }
  }
  function exportModel() {
    if (!ready()) return
    const name = (row?.name || title()).replace(/[^\p{L}0-9_-]/gu, '_').slice(0, 52)
    const gap = Number.isFinite(data.gap)
      ? ' · separación mínima ' + data.gap.toFixed(2) + ' mm. Si escalas en el laminador, también cambiará esa separación.'
      : ''
    exportOptions({
      title: 'Exportar flexi',
      info: `<p>${esc(title())} · ${el('#fxsize').textContent}</p>
        <p class="small">${data.meshes.length} ${data.meshes.length === 1 ? 'pieza' : 'piezas'}${gap}</p>
        <p class="small">El modelo se exporta en reposo. Si imprimes en casa, revisa ${p.mode === 'spring' ? 'las espiras y los puentes' : 'la holgura y la primera capa'}. ${data.warnings.map(esc).join(' ')}</p>`,
      prefix: `IMPRETAM-${modes[p.mode][0]}-${name}`,
      model: neutral(live),
      onProject: mountProjectOptions,
      onQuote: () => el('#fxBuy').click(),
    })
  }
  panel()
  if (incoming) upload(incoming)
  else if (imported) begin(direct())
  else refresh(0, true)
  return () => {
    auto.dispose()
    dead = true
    cancelInspection()
    kill()
    stop()
    document.body.classList.remove('fxopen', 'enlarged')
    document.removeEventListener('keydown', key)
    view.close()
  }
}
