import { i, modal, download } from '../shared/common.js'
import { mountModelLink } from './model-link-form.js'
import { modelByteLimit } from './model-link.js'
import { filesPage, requestProject } from './model-project.js'
import { listModelArchive } from './model-archive.js'
import { followFolder } from './model-folder.js'
import { rememberProject } from './model-transfer.js'
import './model-sources.css'

const accept = review => '.stl,.3mf,.zip' + (review ? '' : ',.obj')
const local = file => ({
  name:file.name, format:file.name.split('.').pop().toLowerCase(),
  bytes:file.size, open:async()=>file,
})
const mb = n => n < 1e6 ? Math.ceil(n/1000)+' KB' : +(n/1e6).toFixed(1)+' MB'

export function mountSources(container,open,{review=false,chooser=false}={}) {
  container.classList.add('modelSources')
  container.innerHTML = `
    <form class="printLink" novalidate autocomplete="off">
      <label for="modelURL">${i('Link',17)} Importar desde un enlace</label>
      <div class="linkEntry">
        <input id="modelURL" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false"
          placeholder="https://…" aria-describedby="linkHelp linkStatus">
        <button class="btn" type="submit">Importar</button>
      </div>
      <p id="linkHelp">Pega un enlace de MakerWorld, Printables o un archivo público. En un 3MF puedes elegir la placa o pieza.</p>
      <p id="linkStatus" role="status"></p>
      <div class="linkActions" hidden>
        <a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a>
        <button type="button" class="linebtn" data-local>Abrir descarga</button>
      </div>
    </form>
    <div class="sourceAssist" hidden>
      <label>Placas que quieres imprimir (opcional)
        <input type="text" data-plates maxlength="60" placeholder="Todas o escribe 1, 3, 5"></label>
      <a class="btn" data-request-model target="_blank" rel="noopener noreferrer">${i('MessageCircle',17)} Pedir revisión por WhatsApp</a>
      <small data-plate-note>Comparte el enlace con el taller sin descargar el modelo.</small>
    </div>
    <input type="file" hidden multiple data-source-file accept="${accept(review)}">
    ${chooser ? `<button class="linebtn sourceChoose" data-local>${i('FolderOpen',18)} Elegir archivos o un ZIP</button>` : ''}
    <details class="sourceFolder" hidden>
      <summary>Abrir automáticamente el 3MF al descargarlo</summary>
      <p>Elige una carpeta para este proyecto y guarda ahí tu descarga desde el sitio de origen. Durante 10 minutos abriremos el próximo 3MF o mostraremos los archivos nuevos. Todo se procesa en tu equipo.</p>
      <button type="button" class="textbutton" data-folder>Elegir carpeta del proyecto</button>
    </details>
    <div class="sourceMessage" role="status"></div>
    <section class="sourceResults" hidden>
      <div class="sourceTitle"><button class="icon" type="button" aria-label="Volver a los archivos" data-prev>${i('ArrowLeft',17)}</button>
        <strong></strong><button type="button" class="icon" data-dismiss aria-label="Cerrar selección">${i('X',18)}</button></div>
      <select class="sourceScope" aria-label="Placa o conjunto" hidden></select>
      <input type="search" aria-label="Buscar una pieza" placeholder="Buscar archivo o pieza">
      <div class="sourceList"></div>
      <p class="sourceHelp"></p>
    </section>`
  const q = selector => container.querySelector(selector)
  const form=q('form'), input=q('[data-source-file]'), msg=q('.sourceMessage')
  const panel=q('.sourceResults'), list=q('.sourceList'), search=q('[type=search]')
  const folder=q('.sourceFolder'), track=q('[data-folder]')
  const scope=q('.sourceScope')
  const assistance=q('.sourceAssist'),platesField=q('[data-plates]'),request=q('[data-request-model]')
  const thumbnails=[]
  let pending, watching, stack=[], closed=false

  function clearRows() {
    list.replaceChildren()
    for (const url of thumbnails.splice(0)) URL.revokeObjectURL(url)
  }

  function stopWatching() {
    watching?.abort()
    watching=undefined
    track.textContent='Elegir carpeta del proyecto'
  }
  function reset() {
    stopWatching()
    pending?.abort()
    pending=undefined
    stack=[]
    folder.open=false
    assistance.hidden=true
    request.removeAttribute('href')
    platesField.oninput=null
    platesField.value=''
    container.classList.remove('sourceBlocked')
    q('#linkHelp').hidden=false
    if(chooser) q('.sourceChoose').hidden=false
    folder.hidden=panel.hidden=true
    msg.textContent=''
    clearRows()
    search.oninput=scope.onchange=null
  }
  function show(entries,title,help='',parent) {
    const items=entries.filter(item=>!review || item.format!=='obj')
    if (!items.length) throw Error('Elige un STL, un 3MF o un ZIP que contenga uno de esos formatos.')
    stack.push({items,title,help,parent})
    draw()
  }
  function draw() {
    const current=stack.at(-1)
    panel.hidden=!current
    if (!current) return
    msg.textContent=''
    const plates=current.items.filter(item=>item.isPlate)
    scope.hidden=!plates.length
    scope.replaceChildren()
    if (plates.length) {
      scope.add(new Option('Placas completas ('+plates.length+')','plates'))
      for (const item of plates)
        scope.add(new Option('Placa '+item.plate+' y sus piezas',String(item.plate)))
      scope.add(new Option('Proyecto completo y todas las piezas','all'))
    }
    q('.sourceTitle strong').textContent=plates.length ? 'Elige una placa o pieza' : current.title+' · '+current.items.length
    q('[data-prev]').hidden=stack.length<2
    q('.sourceHelp').textContent=plates.length ? 'Revisa una placa a la vez para comprobar el tamaño real en la cama. Cada placa se abre como STL sin colores.' : current.help
    scope.onchange=()=>{search.value='';search.oninput()}
    search.value=''
    search.oninput=()=>{
      const needle=search.value.toLocaleLowerCase().trim()
      const visible=current.items.filter(item=>scope.hidden || (scope.value==='all' ? !item.isPlate :
        scope.value==='plates' ? item.isPlate : item.buildItem!==-1 && item.plates?.includes(Number(scope.value)) && (item.isPlate || item.plates.length===1)))
        .sort((a,b)=>Number(!!b.isPlate)-Number(!!a.isPlate))
      search.hidden=visible.length<6
      clearRows()
      for (const item of visible) {
        if (!item.name.toLocaleLowerCase().includes(needle)) continue
        const row=document.createElement('div')
        row.className='sourceRow'
        row.innerHTML=`<button type="button" class="sourceOpen"><span></span><strong></strong><small></small>${i('ArrowRight',16)}</button>
          <button type="button" class="icon" data-download-item>${i('Download',16)}</button>`
        row.querySelector('span').textContent=item.format.toUpperCase()
        if (item.isPlate) {
          row.classList.add('sourcePlate')
          row.querySelector('span').innerHTML=i('Layers',18)
          if (item.preview instanceof Blob) {
            const image=new Image()
            image.alt=''
            image.src=URL.createObjectURL(item.preview)
            thumbnails.push(image.src)
            row.querySelector('span').replaceChildren(image)
          }
        }
        row.querySelector('strong').textContent=item.name
        row.querySelector('small').textContent=[item.isPlate ? 'Placa '+item.plate+' completa' : '',item.bytes ? mb(item.bytes) : ''].filter(Boolean).join(' · ')
        const launch=row.querySelector('.sourceOpen')
        launch.onclick=()=>run(signal=>select(item,current.parent,signal),item)
        const save=row.querySelector('[data-download-item]')
        save.setAttribute('aria-label','Descargar '+item.name)
        save.title='Descargar '+item.name
        save.onclick=()=>run(async signal=>{
          const file=await item.open(signal)
          signal.throwIfAborted()
          download(file,file.name)
          msg.textContent='Descarga preparada.'
        },item)
        list.append(row)
      }
      if (!list.children.length) list.textContent='No hay coincidencias.'
      list.scrollTop=0
    }
    search.oninput()
  }

  function done(file,item) {
    reset()
    open(file,item)
  }
  async function select(item,parent,signal) {
    if (!review && parent && Number.isInteger(item.buildItem) && parent.size<=24000000 && item.bytes<=30000084) {
      if(stack.at(-1)?.items?.length>1) rememberProject(parent,parent)
      done(parent,item.buildItem)
      return
    }
    const file=await item.open(signal)
    signal.throwIfAborted()
    if (parent && /\.3mf$/i.test(parent.name) && stack.at(-1)?.items?.length>1) rememberProject(file,parent)
    await read(file,signal)
  }
  async function read(file,signal,preferred) {
    signal.throwIfAborted()
    const limit=modelByteLimit(file.name)
    if (!limit || !file.size || file.size>limit)
      throw Error(limit ? 'El archivo está vacío o supera '+limit/1e6+' MB.' : 'Elige un modelo 3D o un ZIP.')
    if (review && /\.obj$/i.test(file.name)) throw Error('Para revisar la impresión elige un STL o un 3MF.')
    if (!/\.(3mf|zip)$/i.test(file.name)) return done(file)
    const items=await listModelArchive(file,signal)
    signal.throwIfAborted()
    const mf=/\.3mf$/i.test(file.name)
    const selected=Number.isInteger(preferred) && items.find(item=>item.buildItem===preferred)
    if (selected || (mf && items.length===1)) return select(selected || items[0],file,signal)
    const hint=mf ? (review ? 'Se revisará la geometría en milímetros. El archivo original conserva sus colores.' :
      'Las piezas internas se abren como STL. Para conservar la información de pintura usa el 3MF compatible completo.') :
      'Selecciona el archivo que quieras abrir. También puedes descargarlo por separado.'
    show(items,mf?'Elige qué abrir':'Archivos del ZIP',hint,mf ? file : undefined)
  }
  async function run(task,item) {
    if (closed) return
    stopWatching()
    pending?.abort()
    const controller=pending=new AbortController()
    const timer=setTimeout(()=>controller.abort(),180000)
    msg.textContent=item?.href ? 'Descargando…' : 'Preparando el archivo…'
    const cancel=document.createElement('button')
    cancel.type='button'
    cancel.textContent='Cancelar'
    cancel.className='textbutton'
    cancel.onclick=()=>{controller.abort(); msg.textContent='Operación cancelada.';pending=undefined}
    msg.append(cancel)
    try {
      await task(controller.signal)
    } catch(error) {
      if (pending!==controller) return
      msg.textContent=controller.signal.aborted ? 'El archivo tardó demasiado. Inténtalo de nuevo.' : error.message
      if (item?.href) {
        const a=document.createElement('a')
        a.href=item.href
        a.target='_blank'
        a.rel='noreferrer noopener'
        a.textContent='Descargar en el sitio de origen ↗'
        msg.append(a)
      }
    } finally {
      clearTimeout(timer)
      if (pending===controller) pending=undefined
    }
  }
  function localFiles(files,preferred) {
    const chosen=Array.from(files).filter(f=>modelByteLimit(f.name))
    form.reset()
    if (!chosen.length) {
      msg.textContent='Selecciona un modelo o un ZIP compatible.'
      return
    }
    if (chosen.length===1) return run(signal=>read(chosen[0],signal,preferred))
    try {show(chosen.map(local),'Elige un archivo')} catch(e) {msg.textContent=e.message}
  }
  function choose() {input.click()}
  input.onchange=()=>{if(input.files.length) localFiles(input.files);input.value=''}
  if (chooser) q('.sourceChoose').onclick=choose
  q('[data-dismiss]').onclick=()=>form.reset()
  q('[data-prev]').onclick=()=>{pending?.abort();pending=undefined;stack.pop();draw()}
  track.onclick=async()=>{
    if (watching) {stopWatching();msg.textContent='Detección detenida.';return}
    const controller=watching=new AbortController()
    try {
      const dir=await window.showDirectoryPicker({mode:'read',id:'impretam-modelos'})
      controller.signal.throwIfAborted()
      track.textContent='Dejar de detectar descargas'
      msg.textContent='Guarda las descargas en «'+dir.name+'».'
      await followFolder(dir,controller.signal,files=>{
        if (files.length===1 && /\.3mf$/i.test(files[0].name)) {
          localFiles(files)
          return
        }
        stack=[]
        show(files.map(local),'Descargas nuevas')
      })
      msg.textContent='Detección finalizada.'
    } catch(error) {
      if (error.name!=='AbortError') msg.textContent='No se pudo leer la carpeta. Usa Elegir descarga.'
    } finally {
      if(watching===controller) stopWatching()
    }
  }
  const cleanup=mountModelLink(form,file=>localFiles([file]),choose,{
    reset,review,
    manual:link=>{
      folder.hidden=!link.project || !window.showDirectoryPicker
      q('#linkHelp').hidden=true
      if(chooser) q('.sourceChoose').hidden=true
      if (link.project) {
        container.classList.add('sourceBlocked')
        assistance.hidden=false
        const note=q('[data-plate-note]')
        platesField.oninput=()=>{
          try {
            request.href=requestProject(link,platesField.value)
            request.removeAttribute('aria-disabled')
            note.textContent='Comparte el enlace con el taller sin descargar el modelo.'
          } catch(error) {
            request.removeAttribute('href')
            request.setAttribute('aria-disabled','true')
            note.textContent=error.message
          }
        }
        platesField.oninput()
      }
    },
    project:(items,link)=>{
      const a=q('.linkActions a')
      a.href=filesPage(link)
      a.textContent='Abrir '+link.project+' ↗'
      q('.linkActions').hidden=false
      try {show(items,link.project,'Elige una pieza para abrirla o usa la flecha de descarga.')}
      catch (error) {msg.textContent=error.message}
    },
  })
  container.ondragover=e=>e.preventDefault()
  container.ondrop=e=>{
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer.files.length) localFiles(e.dataTransfer.files)
    else {
      q('#modelURL').value=e.dataTransfer.getData('text/plain')
      form.requestSubmit()
    }
  }
  return {localFiles,dispose(){closed=true;cleanup();reset()}}
}

export function showSources(open,files) {
  const d=modal('Abrir en el visor 3D','<div data-model-sources></div>')
  const host=d.querySelector('[data-model-sources]')
  const importer=mountSources(host,(file,item)=>{
    d.close()
    open(file,item)
  },{chooser:true})
  d.addEventListener('close',()=>importer.dispose(),{once:true})
  if (files.length) importer.localFiles(files)
  else host.querySelector('#modelURL').focus()
}
