import { $, i, jump, toast } from '../shared/common.js'
import { queueModel } from '../editor/model-import.js'
import { quoteOnly, sendQuote } from '../shop/pages.js'
import { mountVisualSearch } from '../catalog/visual-search.js'
import { modelByteLimit } from './model-link.js'
import { requestProject } from './model-project.js'
import { mountSources } from './model-sources.js'
import { setBuildItem } from './model-transfer.js'
import './printPage.css'

export function startPrint(file, buildItem) {
  if (!file) return
  if (!file.size || file.size > modelByteLimit(file.name)) {
    const message = 'Elige un STL de hasta 160 MB, 3MF de 80 MB, ZIP de 180 MB u OBJ de 24 MB.'
    const error = $('#printError')
    if (error) error.textContent = message
    else toast(message)
    return
  }
  setBuildItem(file,buildItem)
  queueModel(file)
  jump('#imprime/revisar')
}

export function printPage(root) {
  root.innerHTML = `<section class="wrap printPage">
    <h1>Imprime tu modelo</h1>
    <p>Abre un archivo de tu dispositivo para revisar las medidas y cotizar la impresión.</p>
    <div class="printLayout">
      <div class="printSources">
        <div class="printUpload">
          ${i('FileBox',48)}
          <h2>Arrastra tu modelo aquí</h2>
          <p>STL hasta 160 MB · 3MF 80 MB · ZIP 180 MB · OBJ 24 MB</p>
          <button class="btn" id="choosePrint">${i('FolderOpen',18)} Elegir archivos</button>
          <input hidden multiple type="file" id="printFile" accept=".stl,.3mf,.obj,.zip">
          <p>Visor y revisión hasta 3 millones de triángulos. Solicitud de cotización hasta 600 000. El taller confirma el precio.</p>
          <p id="printError" role="alert"></p>
        </div>
        <div data-model-sources></div>
        <details class="printRequest">
          <summary>Cotizar por WhatsApp con un enlace</summary>
          <div>
            <p id="requestHelp">Comparte un proyecto de MakerWorld o Printables con el taller. Aquí no se abre ni se descarga el modelo.</p>
            <label>Enlace del proyecto
              <input type="url" data-project-url inputmode="url" maxlength="2048" autocomplete="off" autocapitalize="none"
                spellcheck="false" placeholder="https://…" aria-describedby="requestHelp requestStatus">
            </label>
            <label>Placas (opcional)
              <input type="text" data-plates maxlength="60" autocomplete="off" placeholder="Todas o escribe 1, 3-5" aria-describedby="requestStatus">
            </label>
            <p id="requestStatus" role="status"></p>
            <a class="linebtn" data-request-model target="_blank" rel="noopener noreferrer" aria-disabled="true">${i('MessageCircle',17)} Abrir WhatsApp</a>
          </div>
        </details>
        <div id="visualModelSearch"></div>
      </div>
      <div class="printSteps">
        <h2>${quoteOnly ? 'Cómo cotizar tu impresión' : 'Cómo pedir tu impresión'}</h2>
        <div>${i('Scan',22)}<p><strong>Revisa tu modelo</strong>Comprueba el tamaño y la orientación en el visor 3D.</p></div>
        <div>${i('Layers',22)}<p><strong>Configura tu pieza</strong>Indica la cantidad. Si el modelo no tiene color, elige también el acabado.</p></div>
        ${quoteOnly
          ? `<div>${i('MessageCircle',22)}<p><strong>Cotiza desde el carrito</strong>Descarga el modelo antes de agregarlo. ${sendQuote}</p></div>`
          : `<div>${i('Package',22)}<p><strong>Revisa el pedido</strong>Al agregar la pieza se guarda su STL en el servidor. Elige envío o recolección antes de confirmar.</p></div>`}
      </div>
    </div>
    <p>¿Tienes dudas sobre la malla? <a href="#revisar-stl">Revisar STL antes de imprimir</a></p>
    ${quoteOnly ? '<p><a href="#archivos">Abrir un proyecto de este dispositivo</a></p>' : '<p>¿Ya guardaste tu modelo? <a href="#archivos">Abrir mis archivos STL</a></p>'}
  </section>`
  const input = $('#printFile')
  const sources = mountSources(root.querySelector('[data-model-sources]'),startPrint)
  mountVisualSearch(root.querySelector('#visualModelSearch'), 'models')
  $('#choosePrint').onclick = () => input.click()
  input.onchange = () => {
    if(input.files.length) sources.localFiles(input.files)
    input.value = ''
  }
  const area = $('.printUpload')
  area.ondragover = e => { e.preventDefault(); area.classList.add('over') }
  area.ondragleave = () => area.classList.remove('over')
  area.ondrop = e => {
    e.preventDefault()
    e.stopPropagation()
    area.classList.remove('over')
    sources.localFiles(e.dataTransfer.files)
  }
  const request = root.querySelector('[data-request-model]')
  const url = root.querySelector('[data-project-url]')
  const plates = root.querySelector('[data-plates]')
  const status = root.querySelector('#requestStatus')
  url.oninput = plates.oninput = () => {
    request.removeAttribute('href')
    request.setAttribute('aria-disabled','true')
    status.textContent = ''
    if (!url.value.trim()) return
    try {
      request.href = requestProject(url.value, plates.value)
      request.removeAttribute('aria-disabled')
    } catch (error) {
      status.textContent = error.message
    }
  }
  return sources.dispose
}
