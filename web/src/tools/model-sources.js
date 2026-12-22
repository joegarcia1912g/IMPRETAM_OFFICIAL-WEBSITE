import { i, modal, download } from '../shared/common.js'
import { modelByteLimit } from './model-link.js'
import { listModelArchive } from './model-archive.js'
import { rememberProject } from './model-transfer.js'
import './model-sources.css'

const local = file => ({
  name:file.name, format:file.name.split('.').pop().toLowerCase(),
  bytes:file.size, open:async()=>file,
})
const mb = n => n < 1e6 ? Math.ceil(n/1000)+' KB' : +(n/1e6).toFixed(1)+' MB'

export function mountSources(container,open,{review=false,chooser=false}={}) {
  container.classList.add('modelSources')
  container.hidden = !chooser
  container.innerHTML = `
    ${chooser ? `<input type="file" hidden multiple data-source-file accept=".stl,.3mf,.zip${review ? '' : ',.obj'}">
      <button class="linebtn sourceChoose" type="button">${i('FolderOpen',18)} Elegir archivos o un ZIP</button>` : ''}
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
  const msg=q('.sourceMessage')
  const panel=q('.sourceResults'), list=q('.sourceList'), search=q('[type=search]')
  const scope=q('.sourceScope')
  const thumbnails=[]
  let pending, stack=[], closed=false

  function clearRows() {
    list.replaceChildren()
    for (const url of thumbnails.splice(0)) URL.revokeObjectURL(url)
  }

  function reset() {
    pending?.abort()
    pending=undefined
    stack=[]
    panel.hidden=true
    container.hidden=!chooser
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
        launch.onclick=()=>run(signal=>select(item,current.parent,signal))
        const save=row.querySelector('[data-download-item]')
        save.setAttribute('aria-label','Descargar '+item.name)
        save.title='Descargar '+item.name
        save.onclick=()=>run(async signal=>{
          const file=await item.open(signal)
          signal.throwIfAborted()
          download(file,file.name)
          msg.textContent='Descarga preparada.'
        })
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
  async function select(item,parent,signal,hasChoices=true) {
    if (!review && parent && Number.isInteger(item.buildItem) && parent.size<=24000000 && item.bytes<=30000084) {
      rememberProject(parent,parent,hasChoices)
      done(parent,item.buildItem)
      return
    }
    const file=await item.open(signal)
    signal.throwIfAborted()
    if (parent && /\.3mf$/i.test(parent.name)) rememberProject(file,parent,hasChoices)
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
    if (selected || (mf && items.length===1)) return select(selected || items[0],file,signal,items.length>1)
    const hint=mf ? (review ? 'Se revisará la geometría en milímetros. El archivo original conserva sus colores.' :
      'Las piezas internas se abren como STL. Para conservar la información de pintura usa el 3MF compatible completo.') :
      'Selecciona el archivo que quieras abrir. También puedes descargarlo por separado.'
    show(items,mf?'Elige qué abrir':'Archivos del ZIP',hint,mf ? file : undefined)
  }
  async function run(task) {
    if (closed) return
    pending?.abort()
    const controller=pending=new AbortController()
    const timer=setTimeout(()=>controller.abort(),180000)
    msg.textContent='Preparando el archivo…'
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
    } finally {
      clearTimeout(timer)
      if (pending===controller) pending=undefined
    }
  }
  function localFiles(files,preferred) {
    const chosen=Array.from(files).filter(f=>modelByteLimit(f.name))
    reset()
    container.hidden=false
    if (!chosen.length) {
      msg.textContent='Selecciona un modelo o un ZIP compatible.'
      return
    }
    if (chosen.length===1) return run(signal=>read(chosen[0],signal,preferred))
    try {show(chosen.map(local),'Elige un archivo')} catch(e) {msg.textContent=e.message}
  }
  if (chooser) {
    const input=q('[data-source-file]')
    q('.sourceChoose').onclick=()=>input.click()
    input.onchange=()=>{if(input.files.length) localFiles(input.files);input.value=''}
  }
  q('[data-dismiss]').onclick=reset
  q('[data-prev]').onclick=()=>{pending?.abort();pending=undefined;stack.pop();draw()}
  container.ondragover=e=>e.preventDefault()
  container.ondrop=e=>{
    e.preventDefault()
    e.stopPropagation()
    localFiles(e.dataTransfer.files)
  }
  return {localFiles,dispose(){closed=true;container.ondragover=container.ondrop=null;reset()}}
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
  else host.querySelector('.sourceChoose').focus()
}
