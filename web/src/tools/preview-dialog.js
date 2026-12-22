import { appBy } from './catalog.js'
import { i, modal } from '../shared/common.js'

// The gallery is replaced on every search. Keep one listener and load the
// geometry engines only after the visitor explicitly opens a model.
document.addEventListener('click', async (event) => {
  const trigger = event.target.closest('[data-preview-tool]')
  if (!trigger) return
  const app = appBy(trigger.dataset.previewTool)
  if (!app) return
  const dialog = modal(app.title, `<section class="toolPreview">
    <div class="toolStage"><canvas aria-label="Modelo 3D de ${app.title}"></canvas>
      <span role="status">Preparando la vista 3D…</span></div>
    <div class="toolActions" hidden>
      <button class="linebtn" data-rotate aria-pressed="false">${i('RotateCcw', 17)} Girar</button>
      <button class="icon" data-out aria-label="Alejar">${i('ZoomOut')}</button>
      <button class="icon" data-in aria-label="Acercar">${i('ZoomIn')}</button>
      <button class="linebtn" data-reset>Restablecer</button>
    </div>
    <p class="toolSize"></p>
    <a class="btn" href="${app.path}">Personalizar ${i('ArrowRight', 17)}</a>
  </section>`)
  const panel = dialog.querySelector('.toolPreview')
  const controller = new AbortController()
  dialog.addEventListener('close', () => {
    controller.abort()
    panel.remove()
  }, { once: true })
  try {
    const { showPreview } = await import('./model-preview.js')
    if (dialog.open && panel.isConnected) await showPreview(panel, app.id, controller.signal)
  } catch {
    if (!controller.signal.aborted && panel.isConnected)
      panel.querySelector('[role="status"]').textContent = 'No se pudo abrir la vista 3D. Intenta abrir el editor con Personalizar.'
  }
})
