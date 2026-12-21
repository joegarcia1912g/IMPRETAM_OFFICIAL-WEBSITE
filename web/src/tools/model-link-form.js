import { downloadModel, parseModelLink } from './model-link.js'

export function mountModelLink(form, startPrint, chooseFile) {
  const input = form.querySelector('input')
  const submit = form.querySelector('[type="submit"]')
  const status = form.querySelector('[role="status"]')
  const actions = form.querySelector('.linkActions')
  const source = form.querySelector('a')
  let pending

  function reset() {
    pending?.abort()
    pending = undefined
    submit.textContent = 'Importar'
    status.textContent = ''
    input.removeAttribute('aria-invalid')
    actions.hidden = true
    source.removeAttribute('href')
  }
  function manual(link, reason = '') {
    status.textContent = reason + ' Abre el sitio, descarga el modelo y elige el archivo aquí.'
    source.href = link.href
    source.textContent = 'Abrir ' + link.host + ' ↗'
    actions.hidden = false
  }

  form.querySelector('[type="button"]').onclick = chooseFile
  input.oninput = form.onreset = reset
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (pending) {
      reset()
      status.textContent = 'Descarga cancelada.'
      return
    }
    reset()
    let link
    try {
      link = parseModelLink(input.value)
    } catch (error) {
      input.setAttribute('aria-invalid', 'true')
      status.textContent = error.message
      input.focus()
      return
    }
    if (!link.format) return manual(link, 'Este enlace lleva a una página.')
    const controller = new AbortController()
    pending = controller
    const timeout = setTimeout(() => controller.abort(), 60000)
    submit.textContent = 'Cancelar'
    status.textContent = 'Descargando ' + link.format.toUpperCase() + '…'
    let file
    try {
      file = await downloadModel(link.href, controller.signal)
    } catch (error) {
      if (pending !== controller) return
      const reason = controller.signal.aborted ? 'La descarga tardó demasiado.' : error.message
      reset()
      return manual(link, reason)
    } finally {
      clearTimeout(timeout)
    }
    if (pending !== controller) return
    form.reset()
    startPrint(file)
  }
  const clear = () => form.reset()
  window.addEventListener('pagehide', clear)
  return () => {
    clear()
    window.removeEventListener('pagehide', clear)
  }
}
