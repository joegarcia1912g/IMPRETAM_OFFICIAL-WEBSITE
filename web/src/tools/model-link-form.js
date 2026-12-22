import { downloadModel, parseModelLink } from './model-link.js'
import { projectFiles, filesPage } from './model-project.js'

export function mountModelLink(form, startPrint, chooseFile, options = {}) {
  const input = form.querySelector('input')
  const submit = form.querySelector('[type="submit"]')
  const status = form.querySelector('[role="status"]')
  const actions = form.querySelector('.linkActions')
  const source = form.querySelector('a')
  let pending

  function reset() {
    options.reset?.()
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
    source.href = filesPage(link)
    source.textContent = 'Abrir ' + (link.project || link.host) + ' ↗'
    actions.hidden = false
    if (link.project) {
      const where = link.project === 'MakerWorld' ? 'Elige el perfil y descarga el 3MF o los archivos originales.' :
        'En Archivos, descarga las piezas o el ZIP del modelo.'
      status.textContent = 'El sitio no expuso una descarga directa. ' + where + ' Después arrastra la descarga aquí.'
    }
    options.manual?.(link)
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
    const listing = link.project && options.project
    if (!link.format && !listing) return manual(link, 'Este enlace lleva a una página.')
    const controller = new AbortController()
    pending = controller
    const timeout = setTimeout(() => controller.abort(), listing ? 9000 : 180000)
    submit.textContent = 'Cancelar'
    status.textContent = listing ? 'Buscando archivos en ' + link.project + '…' : 'Descargando ' + link.format.toUpperCase() + '…'
    let file
    try {
      if (listing) {
        const files = await projectFiles(link, controller.signal)
        if (pending !== controller) return
        reset()
        if (!files.length) return manual(link)
        return options.project(files,link)
      }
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

export async function openModelSources(open, files = []) {
  const route = location.hash
  const { showSources } = await import('./model-sources.js')
  if (location.hash === route) showSources(open, files)
}
