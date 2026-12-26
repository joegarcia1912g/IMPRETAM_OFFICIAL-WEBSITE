import { Box3, Group, Vector3 } from 'three'
import { models } from '../editor/editor.js'
import { viewer } from '../editor/viewer.js'
import { createEngine, releaseModel } from '../engines/studio.js'
import { quoteOnly } from '../shop/pages.js'
import { printEstimate } from '../shop/estimate.js'

async function flexiSample(signal) {
  const [{ default: Motor }, { settings }, { makeModel }] = await Promise.all([
    import('../flex/worker.js?worker'), import('../flex/controls.js'), import('../flex/model.js'),
  ])
  signal.throwIfAborted()
  const params = settings('joints')
  const worker = new Motor()
  let timer
  try {
    const result = await new Promise((resolve, reject) => {
      timer = setTimeout(reject, 30000)
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      worker.onerror = reject
      worker.onmessage = ({ data }) => data.error ? reject(Error(data.error)) : resolve(data)
      worker.postMessage({ params })
    })
    return makeModel(result, params)
  } finally {
    clearTimeout(timer)
    worker.terminate()
  }
}

export async function sampleModel(id, signal) {
  signal.throwIfAborted()
  if (id === 'flexi') return flexiSample(signal)
  if (id === 'kitcard') return (await import('../kit/generate.js')).previewKit(signal)
  const engine = createEngine(models[id])
  signal.addEventListener('abort', engine.dispose, { once: true })
  try {
    const overrides = { anfora: { acabado: 'rombos' }, imagen: { contorno: 'suavizar' } }
    return await engine.generatePreview(overrides[id])
  } finally {
    signal.removeEventListener('abort', engine.dispose)
    engine.dispose()
  }
}

export async function showPreview(panel, id, signal) {
  const model = await sampleModel(id, signal)
  if (signal.aborted || !panel.isConnected) return releaseModel(model)
  // Spin about the centre of the part, even for models laid out on a build plate.
  const pivot = new Group()
  model.position.sub(new Box3().setFromObject(model).getCenter(new Vector3()))
  pivot.add(model)
  const stage = panel.querySelector('.toolStage')
  const spin = panel.querySelector('[data-rotate]')
  let view, frame, last
  function rotate(time) {
    pivot.rotation.z += Math.min(time - last, 60) * 0.0005
    last = time
    view.draw()
    frame = requestAnimationFrame(rotate)
  }
  function play(active) {
    cancelAnimationFrame(frame)
    spin.setAttribute('aria-pressed', String(active))
    spin.lastChild.textContent = active ? ' Pausar' : ' Girar'
    last = performance.now()
    frame = active ? requestAnimationFrame(rotate) : null
  }
  try {
    view = viewer(stage, id)
    const size = view.show(pivot)
    panel.querySelector('.toolSize').textContent = size + ' · Arrastra para girar'
  } catch (error) {
    view?.close()
    releaseModel(model)
    throw error
  }
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame)
    view.close()
  }, { once: true })
  panel.querySelector('[role="status"]').hidden = true
  panel.querySelector('.toolActions').hidden = false
  // Draw the part before running the more expensive volume calculation.
  requestAnimationFrame(() => {
    if (panel.isConnected && !signal.aborted)
      panel.querySelector('.toolSize').insertAdjacentHTML('afterend', printEstimate(model, quoteOnly))
  })
  stage.onpointerdown = () => play(false)
  spin.onclick = () => play(!frame)
  panel.querySelector('[data-in]').onclick = () => view.zoom(1.25)
  panel.querySelector('[data-out]').onclick = () => view.zoom(0.8)
  panel.querySelector('[data-reset]').onclick = () => {
    play(false)
    pivot.rotation.z = 0
    view.reset()
  }
  // Keep the software renderer and reduced-motion devices still until requested.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && stage.querySelector('canvas').getContext('webgl2'))
    play(true)
}
