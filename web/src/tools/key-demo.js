import { $, $$, esc, i } from '../shared/common.js'
import './key-demo.css'

const colors = [
  ['Violeta', '#6834ed'],
  ['Rosa', '#eb2872'],
  ['Naranja', '#f36225'],
  ['Verde jade', '#00877d'],
  ['Azul', '#2170e5'],
  ['Grafito', '#24263b'],
]

// Keep the last valid sample when returning from the editor during this visit.
const sample = {
  texto: 'Sofía',
  fuente: 'pacifico',
  fondo: colors[0][1],
  tinta: '#fffaf0',
  borde: 3.1,
  espesor: 3.4,
  relieve: 2,
  orificio: 4.5,
}

export function keyDemo() {
  return `<section class="nameDemo" aria-labelledby="demoTitle">
    <div class="demoCopy">
      <span class="demoKicker">${i('Layers', 17)} IMPRETAM Studio</span>
      <h2 id="demoTitle">Tu llavero en <em>3D</em></h2>
      <div class="demoLead">Escribe tu nombre y elige un color. Descarga el modelo gratis o pídenos que lo imprimamos.</div>
    </div>
    <form class="demoForm">
      <label class="demoName">Nombre
        <span><input type="text" maxlength="14" autocomplete="off" spellcheck="false"
          value="${esc(sample.texto)}" placeholder="Tu nombre" aria-describedby="demoStatus" required>${i('Pencil', 16)}</span>
      </label>
      <div class="demoColor" role="group" aria-label="Color de la base">
        Color
        <div>${colors
          .map(
            ([name, hex]) => `<button type="button" style="--chip:${hex}" data-color="${hex}"
          aria-label="${name}" title="${name}" aria-pressed="${sample.fondo === hex}">${i('Check', 16)}</button>`,
          )
          .join('')}</div>
      </div>
      <div class="demoActions">
        <button class="btn" type="submit">Abrir en el editor ${i('ArrowRight', 19)}</button>
        <a href="#apps">Ver herramientas ${i('ChevronRight', 16)}</a>
      </div>
    </form>
    <div class="demoScene">
      <div class="demoModel"><canvas role="img" aria-label="Llavero en 3D"></canvas></div>
      <span id="demoStatus" role="status">Preparando tu llavero…</span>
      <button class="demoReset" type="button" aria-label="Restablecer vista" title="Restablecer vista">${i('RotateCcw', 18)}</button>
      <div class="demoMeta">
        <span>${i('Hand', 16)} Arrastra para girar</span>
        <span class="demoSize" title="Medidas sin la argolla metálica"></span>
      </div>
    </div>
  </section>`
}

export function mountKeyDemo(root, loadWorkshop) {
  const form = $('.demoForm', root)
  const input = $('input', form)
  const choices = $$('[data-color]', form)
  const stage = $('.demoModel', root)
  const status = $('#demoStatus', root)
  const reset = $('.demoReset', root)
  const submit = $('[type=submit]', form)
  let engine,
    view,
    part,
    timer,
    disposed = false,
    revision = 0

  function message(text) {
    status.textContent = text
    status.hidden = !text
  }
  function tint() {
    const base = part?.getObjectByName('Base')
    if (base) {
      base.material.color.set(sample.fondo)
      view.draw()
    }
    $('canvas', stage).setAttribute(
      'aria-label',
      'Llavero en 3D de ' +
        sample.texto +
        ', base ' +
        choices.find((b) => b.dataset.color === sample.fondo).title,
    )
  }
  for (const button of choices)
    button.onclick = () => {
      sample.fondo = button.dataset.color
      for (const option of choices) option.setAttribute('aria-pressed', String(option === button))
      tint()
    }
  reset.onclick = () => view?.reset()
  input.addEventListener('focus', () => input.select(), { once: true })

  const ready = Promise.all([
    import('../editor/viewer.js'),
    import('../geometry/text-models.js'),
    import('../engines/studio.js'),
    import('./key-ring.js'),
  ])
    .then(([{ viewer }, { textModels }, { createEngine, releaseModel }, { addKeyRing }]) => {
      if (disposed) return
      view = viewer(stage, 'keySample')
      engine = createEngine(textModels.nombre)
      return { releaseModel, addKeyRing }
    })
    .catch(() => {
      if (!disposed) message('Vista 3D no disponible. Puedes continuar en el editor.')
    })

  async function update() {
    const ticket = ++revision
    const texto = input.value.trim().normalize('NFC')
    const kit = await ready
    if (disposed || ticket !== revision) return false
    if (!texto) {
      message('Escribe un nombre para ver tu llavero.')
      return false
    }
    if (!kit) {
      sample.texto = texto
      return true
    }
    try {
      if (!part || texto !== sample.texto) {
        const params = { ...sample, texto }
        const model = await engine.generatePreview(params)
        if (disposed || ticket !== revision) {
          kit.releaseModel(model)
          return false
        }
        const size = kit.addKeyRing(model, params)
        view.show(model)
        part = model
        sample.texto = texto
        tint()
        $('.demoSize', root).textContent = size
      }
      message('')
      return true
    } catch (error) {
      if (!disposed && ticket === revision) message(error.message)
      return false
    }
  }
  input.oninput = () => {
    ++revision
    clearTimeout(timer)
    timer = setTimeout(update, 160)
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    clearTimeout(timer)
    if (submit.disabled || !(await update())) return
    submit.disabled = true
    const params = { ...sample }
    try {
      const workshop = await loadWorkshop()
      if (!disposed) workshop.startDesign('nombre', params)
    } catch {
      message('No se pudo abrir el editor. Intenta de nuevo.')
    } finally {
      submit.disabled = false
    }
  }
  update()
  return () => {
    disposed = true
    clearTimeout(timer)
    engine?.dispose()
    view?.close()
  }
}
