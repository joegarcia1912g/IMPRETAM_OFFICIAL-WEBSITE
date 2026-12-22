import { $, $$, modal, i, jump } from '../shared/common.js'
import { pickProject, openProject } from './project-file.js'
import { openInFlexi } from '../flex/flex.js'
import { queueModel } from './model-import.js'
import { modelByteLimit } from '../tools/model-link.js'

export function modelPicker(file) {
  const d = modal(
    'Abrir un modelo 3D',
    `<div id="modelPicker"><p>Elige cómo quieres modificarlo.</p><div class="pickSource"><button class="linebtn pressed" data-open="stl" aria-pressed="true">${i('Scale', 17)} Escalar y girar</button><button class="linebtn" data-open="flexi" aria-pressed="false">${i('Move', 17)} Crear un flexi</button></div>
 <label class="uploader">${i('FileUp', 25)}<span>Elige o arrastra un STL, 3MF, ZIP u OBJ</span><input type="file" aria-label="Abrir modelo 3D"></label><p id="fileInfo"></p>
 <div class="end"><button class="textbutton" id="pickFile">${i('FolderOpen', 16)} Abrir proyecto</button><button class="btn" id="goModel" disabled></button></div></div>`,
  )
  $('#pickFile', d).onclick = () => {
    d.close()
    pickProject()
  }
  let target = 'stl'
  const next = $('#goModel', d),
    info = $('#fileInfo', d)
  function update() {
    if (file && /\.impretam$/i.test(file.name)) {
      d.close()
      return openProject(file)
    }
    const limit = target === 'stl' && file ? modelByteLimit(file.name) / 1e6 : 24
    const error = file && (!limit || !file.size || (target === 'flexi' && !/\.(stl|obj|3mf)$/i.test(file.name)) || file.size > limit * 1000000)
    info.textContent = error
      ? (limit ? 'Revisa la extensión y el tamaño del archivo. El límite es de ' + limit + ' MB.' : 'Elige un STL, 3MF, ZIP u OBJ.')
      : file
        ? file.name + ' · ' + (file.size / 1e6).toFixed(2) + ' MB'
        : target==='stl' ? 'STL binario hasta 160 MB, 3MF 80 MB, ZIP 180 MB y OBJ 24 MB.' : 'STL, 3MF u OBJ de hasta 24 MB.'
    next.disabled = !file || error
    next.innerHTML =
      (target === 'flexi' ? 'Abrir en Flexis ' : 'Abrir en el visor ') + i('ArrowRight', 16)
  }
  for (const b of $$('[data-open]', d))
    b.onclick = () => {
      target = b.dataset.open
      for (const opt of $$('[data-open]', d)) {
        opt.classList.toggle('pressed', b === opt)
        opt.setAttribute('aria-pressed', b === opt)
      }
      update()
    }
  $('input', d).onchange = (e) => {
    file = e.target.files[0]
    update()
  }
  d.ondrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    file = e.dataTransfer.files[0]
    update()
  }
  d.onclose = () => {
    d.ondrop = d.onclose = null
  }
  next.onclick = () => {
    if (!file || next.disabled) return
    d.close()
    if (target === 'flexi') openInFlexi(file)
    else {
      queueModel(file)
      jump('#crear/stl')
    }
  }
  update()
}
