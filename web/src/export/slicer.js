import { $, $$, download, esc, i, modal, read, store } from '../shared/common.js'
import './exportOptions.css'

const apps = [
  ['bambu', 'Bambu Studio', 'Boxes'],
  ['orca', 'OrcaSlicer', 'Layers'],
  ['prusa', 'PrusaSlicer', 'Box'],
]
const remote = location.origin === 'https://joegarcia1912g.github.io'
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const api = (remote ? 'http://127.0.0.1:38761' : '') + '/__impretam/laminadores'
let session = ''

async function connectorZip() {
  const [{ default: source }, { strToU8, zipSync }] = await Promise.all([
    import('../../../scripts/laminadores.mjs?raw'),
    import('fflate'),
  ])
  const files = {
    'laminadores.mjs': strToU8(source),
    'Conectar IMPRETAM.cmd': strToU8(
      '@echo off\r\ncd /d "%~dp0"\r\nnode laminadores.mjs\r\npause\r\n',
    ),
    'Instrucciones.txt': strToU8(
      'IMPRETAM · Conexión local\n\nNecesitas Node.js 22 o posterior (https://nodejs.org/) y tu laminador instalado.\nExtrae el ZIP. En Windows abre Conectar IMPRETAM.cmd. En macOS o Linux ejecuta node laminadores.mjs en esta carpeta.\nEscribe el código solo en https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/ y deja la ventana abierta.\nCierra con Ctrl+C al terminar. El código cambia al reiniciar.\nEl conector solo escucha en 127.0.0.1. Guarda una copia temporal del 3MF o STL en este equipo. Guarda tus cambios con otro nombre desde el laminador.\n',
    ),
  }
  download(new Blob([zipSync(files)], { type: 'application/zip' }), 'IMPRETAM-laminadores.zip')
}

async function send(path, code, file, signal) {
  let result
  try {
    result = await fetch(api + path, {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { 'X-Impretam-Slicer': code, 'Content-Type': 'application/octet-stream' },
      body: file,
      signal,
    })
  } catch {
    throw Error(
      'No se pudo conectar. Comprueba que el conector esté abierto y permite el acceso local en el navegador.',
    )
  }
  if (result.status === 403) throw Error('Comprueba el código de sesión y vuelve a intentarlo.')
  if (result.status === 409) throw Error('Espera a que termine de abrirse el otro archivo.')
  if (result.status === 413)
    throw Error(
      'El conector admite hasta 80 MB en 3MF o 160 MB en STL. Usa la descarga para archivos mayores.',
    )
  if (!result.ok || !result.headers.get('Content-Type')?.includes('application/json'))
    throw Error(
      'No se pudo abrir el laminador. Puedes descargar el archivo y abrirlo desde el programa.',
    )
  return result.json()
}

export function mountSlicer(
  host,
  { getFile, original, onSelect, format = '3mf', onlyFile = false },
) {
  const choices = onlyFile ? apps : [...apps, ['other', 'Otro laminador', 'Settings2']]
  host.innerHTML = `
    <h3>Laminador</h3>
    <div class="exportSlicers" role="group" aria-label="Laminador">
      ${choices.map(([id, label, icon]) => `<button type="button" data-slicer="${id}">${i(icon, 18)}${label}</button>`).join('')}
    </div>
    ${
      original
        ? `<label class="slicerProject">Archivo para el laminador
      <select data-version>
        <option value="original">3MF original · todas las placas y colores</option>
        <option value="edited">Copia editada · vista actual</option>
      </select></label>`
        : ''
    }
    <p data-slicer-hint></p>
    <button class="linebtn launchSlicer" type="button" data-launch>${i('ArrowUpRight', 18)}<span></span></button>
    ${
      remote
        ? `<div data-connect hidden>
        <b>Conecta tu computadora</b>
        <p>Con Node.js 22 o superior, descomprime el conector y abre <strong>Conectar IMPRETAM.cmd</strong> en Windows. En Mac o Linux ejecuta <code>node laminadores.mjs</code>. Deja la ventana abierta.</p>
        <button type="button" data-connector class="textbutton">${i('Download', 16)} Descargar conector ZIP</button>
        <label>Código de sesión<input type="text" inputmode="numeric" maxlength="8" autocomplete="off" data-code placeholder="8 dígitos"></label>
        <p>El archivo se abre en tu equipo. También puedes descargarlo sin conectar.</p>
      </div>`
        : ''
    }
    <p data-slicer-status role="status"></p>`
  const button = $('[data-launch]', host),
    message = $('[data-slicer-status]', host)
  const setup = $('[data-connect]', host),
    input = $('[data-code]', host)
  const version = $('[data-version]', host)
  const buttons = $$('[data-slicer]', host)
  let key, label
  const file = () => (version?.value === 'original' ? original : getFile(key))
  function importHint(full) {
    if (full) return 'Se abre el proyecto completo con su pintura y ajustes originales, sin los cambios del visor.'
    if (onlyFile) return ''
    if (key === 'other') return '3MF estándar. El color depende del programa que uses.'
    const scope = original ? 'Solo se incluyen las piezas y colores de la vista actual. ' : ''
    if (key === 'bambu')
      return scope + 'Revisa los filamentos por pieza. Bambu Studio puede usar los tonos de tu proyecto. Para colores estándar elige «Otro laminador».'
    return scope + 'Abre el 3MF como proyecto y revisa la asignación de filamentos en ' + label + '.'
  }

  function select(id) {
    const choice = choices.find((c) => c[0] === id) || choices[0]
    key = choice[0]
    label = choice[1]
    for (const el of buttons) el.setAttribute('aria-pressed', el.dataset.slicer === key)
    const supported =
      key !== 'other' && (local || remote) && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    const full = version?.value === 'original'
    $('[data-slicer-hint]', host).textContent = importHint(full)
    message.textContent = ''
    button.hidden = !supported
    if (setup) setup.hidden = true
    $('span', button).textContent = (remote && !session ? 'Conectar con ' : 'Abrir en ') + label
    onSelect?.(key, full)
  }
  select(read('slicer', 'bambu'))
  if (version) version.onchange = () => select(key)
  for (const el of buttons)
    el.onclick = () => {
      select(el.dataset.slicer)
      store('slicer', key)
    }
  if (setup)
    $('[data-connector]', host).onclick = () =>
      connectorZip().catch(() => {
        message.textContent = 'No se pudo preparar el conector. Recarga e inténtalo de nuevo.'
      })
  button.onclick = async () => {
    if (remote && !session && setup.hidden) {
      setup.hidden = false
      $('span', button).textContent = 'Abrir en ' + label
      input.focus()
      return
    }
    const code = remote ? session || input.value.trim() : 'local'
    if (remote && !/^\d{8}$/.test(code)) {
      message.textContent = 'Escribe los 8 dígitos que aparecen en la ventana del conector.'
      input.focus()
      return
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000)
    const dialog = host.closest('dialog')
    const stop = () => controller.abort()
    dialog.addEventListener('close', stop, { once: true })
    const controls = [button, ...buttons, version, input].filter(Boolean)
    controls.forEach((el) => (el.disabled = true))
    message.textContent = 'Buscando ' + label + ' en tu equipo…'
    try {
      const { installed } = await send('', code, undefined, controller.signal)
      if (remote) {
        session = code
        setup.hidden = true
        input.value = ''
        $('span', button).textContent = 'Abrir en ' + label
      }
      if (!installed?.includes(key)) {
        const found = apps.filter(([id]) => installed?.includes(id)).map(([, name]) => name)
        message.textContent =
          'No encontramos ' +
          label +
          ' en su carpeta habitual. ' +
          (found.length
            ? 'Disponible en tu equipo · ' + found.join(', ') + '.'
            : 'Descarga el archivo y ábrelo desde tu laminador.')
        return
      }
      if (!host.isConnected || !dialog.open) return
      message.textContent = 'Preparando archivo…'
      const payload = file()
      const result = await send('/' + key + '.' + format, code, payload, controller.signal)
      if (result.started !== key) throw Error('Comprueba que el laminador se haya abierto.')
      message.textContent =
        'Se inició ' + label + '. Guarda una copia allí si quieres conservar tus cambios.'
    } catch (e) {
      if (remote) {
        session = ''
        setup.hidden = false
      }
      message.textContent = e.message
    } finally {
      clearTimeout(timeout)
      dialog.removeEventListener('close', stop)
      controls.forEach((el) => (el.disabled = false))
    }
  }
  return { file, active: () => key }
}

export function openSlicerFile(file) {
  const project = /\.3mf$/i.test(file.name)
  const d = modal(
    'Abrir en laminador',
    `<div class="exportPanel">
    <div class="exportInfo"><p>${esc(file.name)}</p></div>
    <p>${project ? 'Se conserva el 3MF completo con su pintura, piezas y placas originales. Elige «Abrir como proyecto» en el laminador.' : 'El STL contiene la geometría de la pieza sin colores de filamento.'}</p>
    <div data-laminador></div>
    <button type="button" data-save-file class="btn">${i('Download', 18)} Descargar ${project ? '3MF original' : 'STL'}</button>
  </div>`,
  )
  mountSlicer($('[data-laminador]', d), {
    getFile: () => file,
    format: project ? '3mf' : 'stl',
    onlyFile: true,
  })
  $('[data-save-file]', d).onclick = () => download(file, file.name)
}
