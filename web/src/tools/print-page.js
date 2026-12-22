import { $, i, jump, toast } from '../shared/common.js'
import { queueModel } from '../editor/model-import.js'
import { mountVisualSearch } from '../catalog/visual-search.js'
import { modelByteLimit } from './model-link.js'
import { mountModelLink } from './model-link-form.js'
import './printPage.css'

export function startPrint(file) {
  if (!file) return
  if (!file.size || file.size > modelByteLimit(file.name)) {
    const message = 'Elige un archivo válido. El límite es de 32 MB para STL y 24 MB para 3MF u OBJ.'
    const error = $('#printError')
    if (error) error.textContent = message
    else toast(message)
    return
  }
  queueModel(file)
  jump('#imprime/revisar')
}

export function printPage(root) {
  root.innerHTML = `<section class="wrap printPage">
    <h1>Imprime tu modelo</h1>
    <p>Elige un archivo o pega un enlace para revisar las medidas y cotizar la impresión.</p>
    <div class="printLayout">
      <div class="printSources">
        <div class="printUpload">
          ${i('FileBox',48)}
          <h2>Arrastra tu modelo aquí</h2>
          <p>STL hasta 32 MB · 3MF y OBJ hasta 24 MB</p>
          <button class="btn" id="choosePrint">${i('FolderOpen',18)} Elegir archivo</button>
          <input hidden type="file" id="printFile" accept=".stl,.3mf,.obj">
          <p id="printError" role="alert"></p>
        </div>
        <form class="printLink" novalidate autocomplete="off">
          <label for="modelURL">Enlace del modelo</label>
          <div class="linkEntry">
            <input id="modelURL" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false"
              placeholder="https://…/modelo.3mf" aria-describedby="linkHelp linkStatus">
            <button class="btn" type="submit">Importar</button>
          </div>
          <p id="linkHelp">Usa un enlace directo público. Si pegas una página de MakerWorld o Bambu Lab, te guiamos para descargar el archivo.</p>
          <p id="linkStatus" role="status"></p>
          <div class="linkActions" hidden>
            <a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a>
            <button type="button" class="linebtn">Elegir archivo descargado</button>
          </div>
        </form>
        <div id="visualModelSearch"></div>
      </div>
      <div class="printSteps">
        <h2>Cómo pedir tu impresión</h2>
        <div>${i('Scan',22)}<p><strong>Revisa tu modelo</strong>Comprueba el tamaño y la orientación en el visor 3D.</p></div>
        <div>${i('Layers',22)}<p><strong>Configura tu pieza</strong>Indica la cantidad. Si el modelo no tiene color, elige también el acabado.</p></div>
        <div>${i('Package',22)}<p><strong>Elige la entrega</strong>Selecciona envío o recolección al finalizar tu pedido.</p></div>
      </div>
    </div>
    <p>¿Tienes dudas sobre la malla? <a href="#revisar-stl">Revisar STL antes de imprimir</a></p>
    <p>¿Ya guardaste tu modelo? <a href="#archivos">Abrir mis archivos STL</a></p>
  </section>`
  const input = $('#printFile')
  const form = root.querySelector('.printLink')
  const chooseFile = () => {
    form.reset()
    input.click()
  }
  const closeLink = mountModelLink(form, startPrint, chooseFile)
  mountVisualSearch(root.querySelector('#visualModelSearch'), 'models')
  $('#choosePrint').onclick = chooseFile
  input.onchange = () => {
    startPrint(input.files[0])
    input.value = ''
  }
  const area = $('.printUpload')
  area.ondragover = e => { e.preventDefault(); area.classList.add('over') }
  area.ondragleave = () => area.classList.remove('over')
  area.ondrop = e => {
    e.preventDefault()
    e.stopPropagation()
    area.classList.remove('over')
    form.reset()
    startPrint(e.dataTransfer.files[0])
  }
  return closeLink
}
