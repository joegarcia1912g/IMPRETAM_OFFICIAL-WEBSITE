import { $, $$, i, modal, toast, download, esc } from '../shared/common.js'
import { mf, stl } from '../export/export.js'
import { mountSlicer } from '../export/slicer.js'
import { releaseModel } from '../engines/studio.js'
import { createProjectAutosave, mountDrafts } from '../editor/project-autosave.js'
import { defaults, designs, fields, palettes, tones, round } from './settings.js'
import { calculate } from './generate.js'
import { kitModel } from './model.js'
import { kitViewer } from './viewer.js'
import { kitProject,readKitProject } from './project.js'
import { kitGuide } from './guide.js'
import { panel } from './panel.js'
import './kit.css'

export function kitCard(root) {
  root.innerHTML = panel()
  const q = s=>$(s,root), all=s=>$$(s,root)
  let p=defaults(), file=null, data, mode='card', selected=0, timer, worker, disposed=false, valid=false, revision=0
  const notice=q('.kcNote'), warning=q('.kcWarn'), name=()=>file?.filename.replace(/\.[^.]+$/,'') || designs[p.preset]
  const basename=()=> 'IMPRETAM-Kit-'+name().replace(/[^\p{L}\d_-]/gu,'_').slice(0,50)
  const auto=createProjectAutosave({scope:'kit-card',extension:'.kitcard',name:basename,snapshot:()=>kitProject(p,file),canSave:()=>valid})
  auto.mount(q('#kcBackup'))
  mountDrafts(q('#kcDrafts'),'kit-card',load)
  const view=kitViewer(q('.kcScene'),id=>{
    if (!valid) return
    selected=id
    colors()
    tab('colors')
  })
  function tab(k) {
    all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===k)))
    all('[data-pane]').forEach(el=>el.hidden=el.dataset.pane!==k)
  }
  function fieldsUI() {
    all('[data-design]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.design===p.preset)))
    q('#kcName').textContent=file?.filename||'Subir mi objeto 3D'
    q('#kcImport').hidden=!file
    q('#kcAxis').value=p.axis
    all('[data-bed]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.bed===p.bedX&&p.bedX===p.bedY)))
    for(const el of all('[data-number]')) el.value=p[el.dataset.number]
    for(const el of all('[data-range]')) {
      el.value=p[el.dataset.range]
      el.style.setProperty('--kc-pct',100*(el.value-el.min)/(el.max-el.min)+'%')
    }
    q('#kcSlot').textContent='Ranura de '+round(p.gauge+p.gap)+' mm'
  }
  function colors() {
    if(selected>=p.count) selected=0
    const picker=q('#kcPiece')
    picker.replaceChildren(new Option('Marco y puentes','-1'), ...Array.from({length:p.count},(_,j)=>
      new Option((j+1)+' · '+(j?'Costilla '+j:'Lomo central'),j)))
    picker.value=selected
    all('[data-ink]').forEach((el,j)=>{
      el.value=p.palette[j]
      el.parentNode.style.setProperty('--kc-ink',el.value)
      el.nextElementSibling.textContent=el.value.toUpperCase()
    })
    const current=selected<0?[p.rail]:tones(p,selected)
    q('.kcSwatches').innerHTML=current.map((value,k)=>`<p>${k?'Detalle':'Principal'}</p><div>${p.palette.map((c,j)=>
      `<button data-slot="${k}" data-tone="${j}" style="background:${c}" aria-pressed="${j===value}" aria-label="${k?'Detalle':'Principal'} · Filamento ${j+1}"></button>`).join('')}</div>`).join('')
  }
  function render(refit=false) {
    const model=kitModel(data,p,mode)
    const measure=view.show(model,mode,refit)
    q('#kcMeasure').textContent=measure.map(v=>+v.toFixed(1)).join(' × ')+' mm'
    const used=new Set([p.palette[p.rail]])
    for (const piece of data.parts) for (const j of tones(p,piece.id).slice(0,piece.parts.length)) used.add(p.palette[j])
    q('#kcInks').innerHTML=[...used].map(c=>`<span style="background:${c}"></span>`).join('')+' '+used.size+' / 4'
    q('#kcCount').textContent=p.count+' piezas'
    const {fits,size,rotate}=data.bed
    const label=q('#kcFits')
    label.classList.toggle('tooBig',!fits)
    label.innerHTML=i(fits?'CircleCheck':'TriangleAlert',16)+(fits?(rotate?'Cabe con giro de 90°':'Cabe en tu cama'):'Excede la cama')
    const diagram=q('.kcPlan div')
    diagram.style.aspectRatio=p.bedX+'/'+p.bedY
    diagram.style.width=Math.min(115,105*p.bedX/p.bedY)+'px'
    diagram.classList.toggle('tooBig',!fits)
    const page=diagram.firstElementChild
    page.style.width=Math.min(105,100*size[0]/p.bedX)+'%'
    page.style.height=Math.min(105,100*size[1]/p.bedY)+'%'
    q('.kcPlan span').innerHTML=`<b>${fits?'Cabe en la cama':'Fuera del área útil'}</b><br>Tarjeta · ${size.join(' × ')} mm<br>Útil · ${p.bedX-2*p.margin} × ${p.bedY-2*p.margin} mm`
    const messages=[]
    if (!fits) messages.push('La tarjeta mide '+size.join(' × ')+' mm. Reduce el largo o cambia la cama de impresión.')
    if (data.bodies>1) messages.push('Se usa el cuerpo '+(p.body+1)+' de '+data.bodies+' del archivo.')
    if (data.fragments) messages.push('Se omitieron '+data.fragments+' secciones sueltas que no podían unirse al lomo. Revisa el armado.')
    if (data.moved) messages.push('Se ajustaron '+data.moved+' de los cortes para evitar puntas o uniones frágiles.')
    if (p.gap<0.1) messages.push('Un encaje tan estrecho puede atascarse. Imprime la probeta primero.')
    warning.innerHTML=messages.map(esc).join(' ')+(!fits&&p.length>75?' <button type="button" data-shrink class="kcLink">Ajustar a la cama</button>':'')
    warning.hidden=!messages.length
  }
  function lock(ok) {
    valid=ok
    q('#export').disabled=!ok || !data.bed.fits
    all('[data-guide],[data-save],[data-test],#kcFits').forEach(b=>b.disabled=!ok)
    q('.kcScene').classList.toggle('kcBusy',!ok)
    q('.kcFoot').hidden=q('.kcReadout').hidden=!ok
    if (!ok) warning.hidden=true
  }
  function fail(error) {
    lock(false)
    notice.classList.add('kcError')
    notice.textContent=error.message || 'No pudimos crear el kit. Revisa el objeto y los ajustes.'
  }
  function generate(changed=true, shrink=false) {
    const ticket=++revision
    clearTimeout(timer)
    worker?.abort()
    const controller=worker=new AbortController()
    lock(false)
    notice.classList.remove('kcError')
    notice.textContent=shrink?'Ajustando a tu impresora…':'Preparando la tarjeta…'
    timer=setTimeout(async()=>{
      try {
        let result=await calculate(p,file,controller.signal)
        for (let attempt=0;shrink && !result.bed.fits && p.length>75 && attempt<5;attempt++) {
          p.length=Math.max(75,Math.min(p.length-1,Math.floor(p.length*result.bed.factor)-2))
          fieldsUI()
          result=await calculate(p,file,controller.signal)
        }
        if (disposed || ticket!==revision) return
        data=result
        const list=q('#kcBody')
        list.parentNode.hidden=data.bodies<2
        list.replaceChildren(...Array.from({length:data.bodies},(_,j)=>new Option('Cuerpo '+(j+1),j)))
        list.value=p.body
        render()
        lock(true)
        notice.textContent=''
        if (changed) auto.changed()
      } catch(e) {
        if (ticket===revision && !disposed) fail(e)
      }
    },changed&&!shrink?135:0)
  }
  function modeTo(next) {
    mode=next
    all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
    if(valid) render(true)
  }
  function updateColor() {
    colors()
    if(valid){render();auto.changed()}
  }
  async function load(input) {
    if(!input) return
    const ticket=++revision
    clearTimeout(timer)
    worker?.abort()
    lock(false)
    notice.textContent='Leyendo el archivo…'
    try {
      const project=/\.kitcard$/i.test(input.name)
      if(!project && (!/\.(stl|obj|3mf)$/i.test(input.name)||input.size>24000000))
        throw Error('Elige un STL, OBJ o 3MF de hasta 24 MB, o un proyecto .kitcard.')
      const next=project?await readKitProject(input):{
        params:{...defaults(),preset:'archivo',bedX:p.bedX,bedY:p.bedY,margin:p.margin},
        file:{filename:input.name,buffer:await input.arrayBuffer()},
      }
      if(ticket!==revision || disposed) return
      auto.reset()
      p=next.params
      file=next.file
      selected=0
      fieldsUI()
      colors()
      tab('design')
      modeTo('card')
      generate(!project)
    }catch(e){
      if(ticket!==revision || disposed) return
      toast(e.message)
      generate(false)
    }
  }
  function card3mf(slicer) {
    const model=kitModel(data,p,'card')
    try { return mf(model,slicer) } finally { releaseModel(model) }
  }
  function exportFile(type, slicer) {
    if(!valid) return
    const base=basename()
    if(type==='guide') return download(kitGuide(data,p,name()),base+'-armado.html')
    if(type==='project') return download(kitProject(p,file),base+'.kitcard')
    if(type!=='sample'&&!data.bed.fits) return
    if(type==='3mf') return download(card3mf(slicer || read('slicer','bambu')),base+'.3mf')
    const model=kitModel(data,p,type==='sample'?'sample':'single')
    try {
      download(stl(model),
        base+(type==='sample'?'-probeta.stl':'.'+type))
    } finally {releaseModel(model)}
  }
  function save(type, slicer) {
    try { exportFile(type, slicer) } catch(e) {toast(e.message || 'No se pudo generar el archivo.')}
  }
  function sample() {
    const d=modal('Prueba de encaje',`<p>Imprime la ranura de ${round(p.gauge+p.gap)} mm y la lengüeta de ${p.gauge} mm con los ajustes del kit, al 100 %.</p>
    <p>Coloca la lengüeta de canto. Si se atora, aumenta la holgura. Si baila, redúcela. Prueba en pasos de 0.05 mm.</p>
    <button class="btn" data-coupon>${i('Download')} Descargar probeta STL</button>`)
    $('[data-coupon]',d).onclick=()=>{save('sample');d.close()}
  }
  function exportKit() {
    if(!valid||!data.bed.fits) return
    const d=modal('Exportar Kit Card',`<div class="exportPanel"><p>${esc(name())} · ${p.count} piezas · ${data.bed.size.join(' × ')} × ${p.gauge} mm</p>
    <div data-laminador></div>
    <div class="kcDownloads"><p>Usa la escala 100 % en tu laminador y revisa los puentes.</p>
    ${[['3mf','Tarjeta 3MF','Colores y piezas'],['stl','Tarjeta STL','Todo unido en un solo material'],['guide','Guía de armado','Ilustrada e imprimible · HTML'],['project','Proyecto editable','Incluye el objeto original · .kitcard']].map(([key,title,info])=>
    `<button data-format="${key}">${i(key==='guide'?'BookOpen':key==='project'?'Save':'Box',21)}<span><b>${title}</b><small>${info}</small></span>${i('Download',18)}</button>`).join('')}</div></div>`)
    const slicer=mountSlicer($('[data-laminador]',d), {getFile:card3mf})
    for(const item of $$('[data-format]',d)) item.onclick=()=>save(item.dataset.format,slicer.active())
  }
  for(const el of all('[data-range],[data-number]')) {
    const key=el.dataset.range||el.dataset.number
    const [label,min,max]=fields[key]
    el.oninput=()=>{
      if(!el.validity.valid) {
        clearTimeout(timer)
        worker?.abort()
        revision++
        fail(Error(label+' debe estar entre '+min+' y '+max+' con pasos de '+fields[key][3]+'.'))
        return
      }
      p[key]=+el.value
      const caret=el.value
      fieldsUI()
      el.value=caret
      colors()
      generate()
    }
    el.onblur=()=>{if(!el.validity.valid){fieldsUI();generate()}}
  }
  for(const input of all('[data-ink]')) input.oninput=()=>{
    p.palette[+input.dataset.ink]=input.value
    updateColor()
  }
  q('#kcAxis').onchange=e=>{p.axis=+e.target.value;generate()}
  q('#kcBody').onchange=e=>{p.body=+e.target.value;generate()}
  q('#kcPiece').onchange=e=>{selected=+e.target.value;colors()}
  const picker=q('#kcFile')
  picker.onchange=()=>{load(picker.files[0]);picker.value=''}
  const area=q('.kcStudio')
  area.ondragover=e=>{e.preventDefault(); area.classList.add('kcDrop')}
  area.ondragleave=e=>{if(!area.contains(e.relatedTarget)) area.classList.remove('kcDrop')}
  area.ondrop=e=>{e.preventDefault();e.stopPropagation();area.classList.remove('kcDrop');load(e.dataTransfer.files[0])}
  q('.kc').onclick=e=>{
    const b=e.target.closest('button')
    if(!b || b.disabled) return
    const d=b.dataset
    if(d.tab) tab(d.tab)
    if(d.mode) modeTo(d.mode)
    if(d.zoom) view.zoom(+d.zoom)
    if('center' in d) view.reset()
    if('top' in d) view.reset(true)
    if('open' in d) picker.click()
    if('save' in d) save('project')
    if('guide' in d) save('guide')
    if('test' in d) sample()
    if('shrink' in d) generate(true,true)
    if(d.design || 'reset' in d) {
      if(d.design && p.preset!==d.design) auto.reset()
      if(d.design) {
        file=null
        p={...p,preset:d.design,body:0,axis:-1,paint:{}}
      } else p={...defaults(),preset:p.preset}
      selected=0
      fieldsUI()
      colors()
      generate()
    }
    if(d.theme || b.id==='kcRepaint') {
      p.palette=[...palettes[+d.theme||0]]
      if(b.id==='kcRepaint'){p.paint={};p.rail=0}
      updateColor()
    }
    if(d.tone) {
      if(selected===-1) p.rail=+d.tone
      else {
        const pair=[...tones(p,selected)]
        pair[+d.slot]=+d.tone
        p.paint[selected]=pair
      }
      updateColor()
    }
    if(d.bed){p.bedX=p.bedY=+d.bed;fieldsUI();generate()}
    if(b.id==='export') exportKit()
    if(b.id==='kcFits') tab('bed')
  }
  tab('design')
  fieldsUI()
  colors()
  modeTo('card')
  generate(false)
  return ()=>{
    disposed=true
    revision++
    worker?.abort()
    clearTimeout(timer)
    view.close()
    auto.dispose()
  }
}
