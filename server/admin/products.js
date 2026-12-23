const states = [['active','En venta'],['soldout','Agotado'],['preorder','Preventa'],['hidden','Oculto']]
const titles = {
  name:'Producto', state:'Estado', stock:'Existencias', lowStock:'Mínimo en almacén', costMXN:'Costo unitario',
  retailMXN:'Precio público', wholesaleMXN:'Mayoreo', minimum:'Mínimo de mayoreo', category:'Categoría',
  spec:'Especificación', info:'Descripción', variant:'Variante', family:'Grupo de variantes',
}
const flags = [['','Todos los estados'],['out','Agotados'],['low','Pocas existencias'],['preorder','Preventa'],
  ['hidden','Ocultos'],['featured','Destacados'],['unpriced','Por cotizar'],['untracked','Sin conteo']]
const fileTypes = '.png,.jpg,.jpeg,.webp,.3mf,.stl,.zip'
const photoURL = id => '/api/product-photo/' + id
const normalized = value => String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const numeric = key => ['stock','lowStock','minimum','costMXN','retailMXN','wholesaleMXN'].includes(key)
const parse = (key,v) => !numeric(key) ? v.trim() : v.trim() ? Number(v.replace(',','.')) : key === 'lowStock' ? 0 : null
const actionable = (button, run, toast) => {
  button.disabled = true
  return Promise.resolve().then(run).catch(e=>toast(e.message)).finally(()=>{ button.disabled=false })
}

export async function products(ctx) {
  const {root,section,esc,toast,dialog,actor,api} = ctx
  const backend = (path,body={},meta) => api('products/'+path,body,meta)
  const {categories,products:rows,revision} = await backend('list')
  if (!root.isConnected) return
  const catalog = new Map(rows.map(p=>[p.sku,p]))
  const canStock = actor.role !== 'costs', canPrice = actor.role !== 'inventory', admin = actor.role === 'admin'
  const stockMode = section==='inventory', designs = section==='designs', prices = section==='prices'
  const choices = (list,value) => list.map(([k,v])=>`<option value="${esc(k)}" ${value===k?'selected':''}>${esc(v)}</option>`).join('')
  const cats = categories.map(c=>[c.id,c.label])
  const photo = (src,alt='') => src ? `<img class="apThumb" loading="lazy" referrerpolicy="no-referrer" src="${esc(src)}" alt="${esc(alt)}">` : ''
  const field = (key,value,disabled=false) => {
    const attr = `data-field="${key}" aria-label="${titles[key]}" ${disabled?'disabled':''}`
    if (key==='state'||key==='category') return `<select ${attr}>${choices(key==='state'?states:cats,value)}</select>`
    if (key==='info') return `<textarea ${attr} maxlength="1800">${esc(value || '')}</textarea>`
    return `<input ${attr} ${numeric(key) ? 'type="number" min="0" step="'+(key.endsWith('MXN')?'0.01':'1')+'"' : 'type="text"'}
      value="${esc(value ?? '')}" placeholder="${key==='stock'?'Sin conteo':key==='retailMXN'?'Cotizar':''}">`
  }
  const refresh = async () => { if(root.isConnected) await products({...ctx,key:''}) }
  const showForm = (title,html,save,label='Guardar') => {
    const d = dialog(title,`<form class="apForm">${html}
      <p role="alert"></p><button type="submit" class="btn primary">${label}</button></form>`)
    const form=d.querySelector('.apForm'), error=form.querySelector('[role=alert]')
    form.onsubmit=e=>{
      e.preventDefault()
      const submit = form.querySelector('[type=submit]')
      if (submit.disabled) return
      error.textContent=''
      actionable(submit, async()=>{await save(form);d.close();toast('Cambios guardados');await refresh()}, msg=>{error.textContent=msg})
    }
    return form
  }

  if (section==='categories') {
    root.innerHTML=`<section class="ap card"><div class="toolbar"><h2>Categorías de la tienda</h2>
      <button class="btn primary" data-new>Nueva categoría</button></div>
      <p>El orden determina la posición en la tienda. Al ocultar una categoría se retiran sus artículos de la vista pública.</p>
      <div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Productos</th><th>Orden</th><th>Estado</th><th></th></tr></thead><tbody>
      ${categories.map((c,i)=>`<tr><td>${esc(c.label)}<small>${esc(c.id)}</small></td><td>${rows.filter(p=>p.category===c.id).length}</td>
        <td>${c.position}</td><td>${c.visible?'Visible':'Oculta'}</td><td><button class="btn" data-edit="${i}">Editar</button></td></tr>`).join('')}
      </tbody></table></div></section>`
    const edit = c=>showForm(c?'Editar categoría':'Nueva categoría',`
      <label>Nombre<input required maxlength="48" name="label" value="${esc(c?.label||'')}"></label>
      <label>Código para el enlace<input name="code" maxlength="50" pattern="[a-z][a-z0-9\\-]*" ${c?'readonly':''} value="${esc(c?.id||'')}" placeholder="piezas-personalizadas"></label>
      <label>Orden<input type="number" required min="0" name="position" value="${c?.position??(categories.length+1)*10}"></label>
      <label><input type="checkbox" name="visible" ${!c||c.visible?'checked':''}> Mostrar en la tienda</label>`,
      f=>{
        const label=f.elements.label.value.trim()
        const id=f.elements.code.value || normalized(label).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
        if (!c && categories.some(row=>row.id===id)) throw Error('Ya existe ese código de categoría.')
        return backend('category',{revision,id,label,position:Number(f.elements.position.value),visible:f.elements.visible.checked})
      })
    root.querySelector('[data-new]').onclick=()=>edit()
    for (const b of root.querySelectorAll('[data-edit]')) b.onclick=()=>edit(categories[+b.dataset.edit])
    return
  }

  const pending=new Map(), selected=new Set()
  let page=0
  const columns = [
    ...(stockMode||prices?[]:['category']),
    ...(canStock&&!prices?['state',...(!designs?['stock','lowStock']:[])]:[]),
    ...(canPrice&&!stockMode?['retailMXN','costMXN','wholesaleMXN','minimum']:[]),
  ]
  const grouped = section==='products' || designs
  root.innerHTML=`<section class="ap card">
    <div class="toolbar"><h2>${designs?'Diseños para descargar':stockMode?'Existencias por código':prices?'Precios y costos':'Catálogo'}</h2>
      ${canStock&&!prices?`<button data-new class="btn primary">${designs?'Subir diseño':'Nuevo producto'}</button>
        <button data-upload class="btn">Importar archivos o ZIP</button><input hidden id="apFiles" type="file" multiple accept="${fileTypes}">`:''}
    </div>
    <p>${designs?'Los originales permanecen privados. Habilita la descarga gratuita solo si tienes permiso de distribución.':
      stockMode?'La existencia en blanco indica que no se lleva conteo. Un cero marca el producto como agotado salvo en preventa.':
      'Edita las celdas o pega columnas desde una hoja de cálculo. Los precios y costos son unitarios en pesos mexicanos.'}</p>
    <div class="toolbar"><input type="search" placeholder="Buscar por nombre o código" aria-label="Buscar producto">
      <select data-category aria-label="Categoría">${choices([['','Todas las categorías'],...cats])}</select>
      <select data-filter aria-label="Estado">${choices(flags,ctx.key)}</select><button class="btn" data-clear>Limpiar</button></div>
    <div class="toolbar apActions"><span data-count></span><button class="btn" data-all>Seleccionar resultados</button>
      <button class="btn" data-bulk>Editar selección</button><button class="btn" data-reset>Descartar</button><button class="btn primary" data-save>Guardar</button></div>
    <p class="apNotice" role="status"></p>
    <div class="table-wrap"><table class="apTable"><thead><tr><th><input type="checkbox" aria-label="Seleccionar página"></th>
      <th>Producto y código</th>${columns.map(key=>'<th>'+titles[key]+'</th>').join('')}<th>Opciones</th></tr></thead><tbody></tbody></table></div>
    <div class="toolbar apPager"><button class="btn" data-prev>Anterior</button><span></span><button class="btn" data-next>Siguiente</button></div>
  </section>`
  const el=s=>root.querySelector(s)
  const search=el('[type=search]'), category=el('[data-category]'), filter=el('[data-filter]'), table=el('tbody')
  const notice = message => { el('.apNotice').textContent=message }
  if(ctx.key&&ctx.key!=='new'&&!flags.some(([k])=>ctx.key===k)) search.value=ctx.key
  const pageCheck=el('th input')
  const get=sku=>({...catalog.get(sku),...pending.get(sku)})
  const patch=(sku,key,value)=>{
    const next=pending.get(sku)||{sku}
    if(value!==(catalog.get(sku)[key]??null)) next[key]=value
    else delete next[key]
    if(Object.keys(next).length>1) pending.set(sku,next)
    else pending.delete(sku)
  }
  function filterRows() {
    const query=normalized(search.value.trim())
    return rows.filter(p=>{
      if (designs&&!p.digital || stockMode&&p.digital || category.value&&category.value!==p.category) return false
      if (query && !normalized([p.sku,p.name,p.variant,p.family].join(' ')).includes(query)) return false
      switch(filter.value){
        case 'low':return p.low
        case 'out':return p.out
        case 'featured':return p.featured
        case 'untracked':return p.stock==null&&!p.digital
        case 'unpriced':return p.retailMXN==null&&!p.free
        default:return !filter.value || p.state===filter.value
      }
    })
  }
  let current=[], filtered=[]
  function update() {
    el('[data-save]').textContent='Guardar cambios ('+pending.size+')'
    el('[data-save]').disabled=el('[data-reset]').disabled=!pending.size
    el('[data-bulk]').disabled=!selected.size
    el('[data-count]').textContent=filtered.length+' resultados · '+selected.size+' seleccionados'
    pageCheck.checked=current.length>0&&current.every(p=>selected.has(p.sku))
    pageCheck.indeterminate=!pageCheck.checked&&current.some(p=>selected.has(p.sku))
  }
  function draw(){
    filtered=filterRows()
    const pages=Math.max(1,Math.ceil(filtered.length/30))
    page=Math.max(0,Math.min(page,pages-1))
    current=filtered.slice(30*page,30*(page+1))
    table.innerHTML=current.map(entry=>{
      const p=get(entry.sku)
      return `<tr data-sku="${esc(p.sku)}" class="${pending.has(p.sku)?'apChanged':''}">
      <td><input type="checkbox" data-select aria-label="Seleccionar ${esc(p.sku)}" ${selected.has(p.sku)?'checked':''}></td>
      <td><div class="apTitle">${photo(p.photo)}<div><strong>${esc(p.name)}</strong><small>${esc(p.sku)} ${esc(p.variant||'')}</small>
        ${p.out||p.low||p.free||!p.visible?`<span class="badge">${!p.visible?'Oculto':p.out?'Agotado':p.low?'Stock bajo':'Gratis'}</span>`:''}
      </div></div></td>
      ${columns.map(k=>'<td>'+field(k,p[k],p.digital&&['stock','lowStock'].includes(k)||p.free&&['retailMXN','wholesaleMXN','minimum'].includes(k))+'</td>').join('')}
      <td>${canStock?`<button class="btn" data-edit>Ficha</button>
      ${stockMode?'<button class="btn" data-history>Movimientos</button>':''}
      ${grouped?'<button class="btn" data-variant>+ Variante</button>':''}`:
      `<small>${p.retailMXN&&p.costMXN!=null?'Margen '+(100*(p.retailMXN-p.costMXN)/p.retailMXN).toFixed(1)+' %':'Sin margen calculado'}</small>`}</td></tr>`
    }).join('')||`<tr><td colspan="${columns.length+3}" class="empty">No se encontraron productos.</td></tr>`
    el('.apPager span').textContent='Página '+(page+1)+' de '+pages
    el('[data-prev]').disabled=!page
    el('[data-next]').disabled=page===pages-1
    update()
  }
  for(const input of [search,category,filter]) input.oninput=()=>{ page=0; draw() }
  el('[data-prev]').onclick=()=>{page--;draw()}
  el('[data-next]').onclick=()=>{page++;draw()}
  pageCheck.onchange=()=>{ for(const p of current) selected[pageCheck.checked?'add':'delete'](p.sku);draw() }
  el('[data-all]').onclick=()=>{for(const p of filtered)selected.add(p.sku);draw()}
  el('[data-clear]').onclick=()=>{search.value=category.value=filter.value='';selected.clear();page=0;draw()}
  el('[data-reset]').onclick=async()=>{if(await ctx.confirm('¿Descartar los cambios sin guardar?')){pending.clear();draw()}}
  table.oninput=e=>{
    const input=e.target, row=input.closest('tr'), sku=row.dataset.sku
    if(input.hasAttribute('data-select')) selected[input.checked?'add':'delete'](sku)
    if(input.dataset.field) {
      patch(sku,input.dataset.field,parse(input.dataset.field,input.value))
      row.classList.toggle('apChanged',pending.has(sku))
    }
    update()
  }
  table.onpaste=e=>{
    const target=e.target, text=e.clipboardData.getData('text/plain')
    if(!target.dataset.field||!/[\t\n]/.test(text))return
    e.preventDefault()
    const start=filtered.findIndex(p=>p.sku===target.closest('tr').dataset.sku), col=columns.indexOf(target.dataset.field)
    const staged=[]
    try {
      text.trimEnd().split(/\r?\n/).forEach((line,r)=>line.split('\t').forEach((s,c)=>{
        const p=filtered[start+r], key=columns[col+c]
        if(!p||!key||!numeric(key)||p.digital&&['stock','lowStock'].includes(key))throw Error('Pega únicamente columnas numéricas dentro del rango editable.')
        const value=parse(key,s)
        if(value!==null&&!Number.isFinite(value))throw Error('Hay una celda con un valor no numérico.')
        staged.push([p.sku,key,value])
      }))
      for(const args of staged)patch(...args)
      draw()
    }catch(e){notice(e.message)}
  }
  el('[data-save]').onclick=e=>actionable(e.currentTarget,async()=>{
    if(!pending.size||!await ctx.confirm('¿Guardar cambios para '+pending.size+' productos?'))return
    await backend('save',{revision,changes:[...pending.values()]})
    pending.clear(); toast('Productos actualizados');await refresh()
  },notice)
  function bulk(){
    const keys=columns.filter(k=>k!=='category'||canStock)
    const d=dialog('Editar '+selected.size+' productos',`<form class="apForm">
      <label>Columna<select name="column">${choices(keys.map(k=>[k,titles[k]]))}</select></label>
      <label>Operación<select name="operation"><option value="set">Asignar valor</option>
      <option value="add">Sumar o restar</option><option value="pct">Ajustar por porcentaje</option></select></label>
      <label>Valor<span data-value></span></label>
      <p>Para reducir un precio 10 %, usa −10. Los ajustes relativos omiten celdas vacías.</p>
      <p role="alert"></p><button class="btn primary">Aplicar a la tabla</button></form>`)
    const f=d.querySelector('form.apForm'), {column,operation}=f.elements
    function setInput(){
      if(!numeric(column.value)){operation.value='set'; operation.disabled=true}
      else operation.disabled=false
      f.querySelector('[data-value]').innerHTML=operation.value==='set'?field(column.value,null):'<input type="number" step="any" required>'
    }
    column.onchange=operation.onchange=setInput; setInput()
    f.onsubmit=e=>{
      e.preventDefault()
      const k=column.value, v=parse(k,f.querySelector('[data-value] > *').value)
      const staged=[]
      for(const sku of selected){
        const p=get(sku), original=p[k]
        if(p.digital&&['stock','lowStock'].includes(k)||p.free&&['minimum','wholesaleMXN','retailMXN'].includes(k))continue
        if(operation.value!=='set'&&original==null)continue
        const raw=operation.value==='pct'?original*(1+v/100):operation.value==='add'?original+v:v
        const next=raw!=null&&numeric(k)?(k.endsWith('MXN')?Math.round(raw*100)/100:Math.round(raw)):raw
        if(numeric(k)&&next!=null&&(!Number.isFinite(next)||next<0)){
          f.querySelector('[role=alert]').textContent='El ajuste deja un valor inválido en '+sku
          return
        }
        staged.push([sku,k,next])
      }
      for(const args of staged)patch(...args)
      d.close();draw();notice('Se ajustaron '+staged.length+' filas. Revisa los cambios antes de guardar.')
    }
  }
  el('[data-bulk]').onclick=bulk
  function cleanSheet(){
    if(!pending.size)return true
    notice('Guarda o descarta los cambios de la tabla antes de abrir otra operación.')
    return false
  }
  async function upload(files){
    const assets=[],duplicates=[]
    for(const file of files){
      const result=await backend('upload',file,{name:file.name})
      assets.push(...result.assets);duplicates.push(...result.duplicates)
    }
    return {assets,duplicates}
  }
  function detail(old,variant=false){
    if(!cleanSheet())return
    const creating=!old||variant
    const p={category:category.value||'creaciones',digital:designs,lowStock:0,state:'active',...old}
    if(variant) Object.assign(p,{family:p.family||p.sku,variant:'',stock:null,assetId:null,free:false,featured:false})
    const photos=[...(p.photos||[])]
    let assetId=p.assetId||null
    const label=(k)=>`<label>${titles[k]}${field(k,p[k])}</label>`
    const form=showForm(variant?'Nueva variante':creating?'Nuevo producto':'Editar producto',`
      <div class="apSplit"><label>Código SKU<input name="sku" required maxlength="80" value="${esc(creating?'':p.sku)}" ${creating?'':'readonly'}></label>
      <label>Tipo<select name="kind" ${creating?'':'disabled'}>${choices([['physical','Físico'],['digital','Descarga digital']],p.digital?'digital':'physical')}</select></label>
      ${['name','category','state','spec','family','variant'].map(label).join('')}</div>
      <small>Las variantes comparten grupo y categoría. Ejemplo de grupo PLA PRO y variante Rojo.</small>
      ${label('info')}
      <div class="apSplit" data-physical>${['stock','lowStock'].map(label).join('')}</div>
      ${canPrice?`<div class="apSplit">${['costMXN','retailMXN','wholesaleMXN','minimum'].map(label).join('')}</div>`:''}
      <label><input name="featured" type="checkbox" ${p.featured?'checked':''}> Destacar en la tienda</label>
      <div data-gallery class="apGallery"></div>
      <label>Añadir fotos o diseño<input name="files" multiple type="file" accept="${fileTypes}"></label>
      <small>La primera foto será la portada. Hasta ocho JPG, PNG o WebP de 10 MB cada una.</small>
      <div data-digital>
        <p data-asset></p>${!creating&&assetId?'<button type="button" class="btn" data-download>Descargar original</button>':''}
        ${admin?`<label><input type="checkbox" name="free" ${p.free?'checked':''}> Descarga gratuita pública</label>`:''}
        <small>El original es privado hasta confirmar el pago, salvo que habilites la descarga gratuita.</small>
      </div>`, async f=>{
        const sku=f.elements.sku.value.trim().toUpperCase()
        if(creating&&catalog.has(sku))throw Error('Ese código ya existe.')
        const digital=f.elements.kind.value==='digital'
        const row={sku:creating?sku:old.sku,digital,featured:f.elements.featured.checked,photos,assetId:digital?assetId:null}
        for(const input of f.querySelectorAll('[data-field]')){
          const k=input.dataset.field
          if(!digital||!['stock','lowStock'].includes(k))row[k]=parse(k,input.value)
        }
        if(admin)row.free=digital&&f.elements.free.checked
        if(row.free)Object.assign(row,{retailMXN:null,wholesaleMXN:null,minimum:null})
        const changes = [row]
        if(variant&&!old.family)changes.push({sku:old.sku,family:row.family,variant:old.variant||old.sku})
        await backend('save',{revision,changes})
      })
    const gallery=form.querySelector('[data-gallery]'), fileInput=form.elements.files
    const display=()=>{
      const digital=form.elements.kind.value==='digital'
      form.querySelector('[data-physical]').hidden=digital
      form.querySelector('[data-digital]').hidden=!digital
      form.querySelector('[data-asset]').textContent=assetId?'Diseño privado vinculado':'Sin archivo de descarga'
      gallery.innerHTML=photos.length?photos.map((id,n)=>`<div>${photo(photoURL(id))}
        <button type="button" class="btn" data-cover="${n}" ${n?'':'disabled'}>Portada</button>
        <button type="button" class="btn" data-remove="${n}">Quitar</button></div>`).join(''):photo(p.photo)
    }
    gallery.onclick=e=>{
      if(e.target.dataset.cover!=null) photos.unshift(...photos.splice(+e.target.dataset.cover,1))
      if(e.target.dataset.remove!=null) photos.splice(+e.target.dataset.remove,1)
      display()
    }
    form.elements.kind.onchange=display
    fileInput.onchange=async()=>{
      const btn=form.querySelector('[type=submit]'), error=form.querySelector('[role=alert]')
      btn.disabled=true;error.textContent='Comprobando archivos…'
      try {
        const {assets,duplicates}=await upload(fileInput.files)
        const models=assets.filter(a=>a.type==='design')
        if(models.length>1)throw Error('Usa la importación por lote para varios diseños.')
        if(models.length){
          if(!creating&&!p.digital)throw Error('Carga este archivo como un producto digital.')
          form.elements.kind.value='digital'
          assetId=models[0].id
        }
        for(const a of assets)if(a.type==='photo'&&!photos.includes(a.id)&&photos.length<8)photos.push(a.id)
        display();error.textContent=models.length&&!photos.length?'No se pudo crear la miniatura. Puedes añadir una foto manualmente.':
          duplicates.length?'Se reutilizaron archivos idénticos.':''
      }catch(e){error.textContent=e.message}
      finally{btn.disabled=false;fileInput.value=''}
    }
    const download=form.querySelector('[data-download]')
    if(download)download.onclick=()=>actionable(download,async()=>{
      const blob=await backend('download',{sku:p.sku})
      const signature=new Uint8Array(await blob.slice(0,2).arrayBuffer())
      const link=root.ownerDocument.createElement('a')
      link.href=URL.createObjectURL(blob);link.download=p.sku+(signature[0]===80&&signature[1]===75?'.3mf':'.stl')
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    },toast)
    display()
  }
  async function importBatch(files){
    if(!files.length||!cleanSheet())return
    notice('Comprobando los archivos y buscando duplicados…')
    const {assets,duplicates}=await upload(files)
    const plans=await backend('plan',{assets})
    notice('')
    const form=showForm('Importar archivos',`
      <p>${plans.length} grupos · ${assets.filter(a=>a.generated).length} miniaturas automáticas · ${duplicates.length} duplicados por contenido. Los productos existentes conservarán datos y precio, pero se actualizarán sus archivos.</p>
      ${plans.some(p=>!p.photos.length)?'<p>Algunos diseños no tienen foto. Los modelos muy grandes o sin geometría compatible requieren una foto manual. Puedes importarlos ocultos y completarlos desde Ficha.</p>':''}
      <div class="apSplit"><label>Categoría para nuevos productos<select name="cat">${choices(cats,category.value || 'creaciones')}</select></label>
        <label>Estado inicial<select name="state">${choices(states,'hidden')}</select></label></div>
      <div class="table-wrap"><table><thead><tr><th>Incluir</th><th>Código y archivo</th><th>Nombre</th>${canPrice?'<th>Precio</th>':''}</tr></thead>
      <tbody>${plans.map((p,n)=>`<tr data-plan="${n}"><td><input type="checkbox" aria-label="Incluir ${esc(p.sku)}" ${p.existing||p.conflict||p.duplicate?'':'checked'} ${p.conflict?'disabled':''}>
        ${photo(p.photos.length?photoURL(p.photos[0]):'')}</td>
        <td><input data-code value="${esc(p.sku)}" ${p.existing?'readonly':''}>
        <small>${esc(p.filename||'')} ${p.conflict?'Conflicto de archivos':p.existing?'Código existente':p.duplicate?'Diseño duplicado':p.digital?'Diseño digital':'Producto físico'} · ${!p.photos.length?'Sin foto':p.generated?'Miniatura automática':p.photos.length+' fotos'}</small></td>
        <td><input data-name value="${esc(catalog.get(p.sku)?.name || p.name)}" ${p.existing?'readonly':''}></td>
        ${canPrice?`<td><input type="number" min="0.01" step="0.01" data-price placeholder="Cotizar" ${p.existing?'disabled':''}></td>`:''}</tr>`).join('')}</tbody></table></div>
      <small>Para asociar fotos en el ZIP usa el mismo nombre del diseño o código de producto. Puedes añadir el sufijo -foto2 para la galería.</small>`,async f=>{
      const changes=[]
      for(const tr of f.querySelectorAll('[data-plan]')){
        if(!tr.querySelector('[type=checkbox]').checked)continue
        const p=plans[+tr.dataset.plan],sku=tr.querySelector('[data-code]').value.trim().toUpperCase()
        const old=catalog.get(sku)
        if(old&&!p.existing)throw Error('Código ya registrado '+sku)
        const row={sku,photos:[...new Set([...(old?.photos||[]),...p.photos])].slice(0,8)}
        if(p.assetId)row.assetId=p.assetId
        if(!old)Object.assign(row,{name:tr.querySelector('[data-name]').value.trim(),digital:!!p.digital,category:f.elements.cat.value,state:f.elements.state.value})
        if(!old&&canPrice)row.retailMXN=parse('retailMXN',tr.querySelector('[data-price]').value)
        changes.push(row)
      }
      if(!changes.length)throw Error('Selecciona al menos un producto.')
      await backend('save',{revision,changes})
    },'Importar selección')
    form.querySelector('input')?.focus()
  }
  if(el('[data-new]')){
    el('[data-new]').onclick=()=>detail(null)
    const file=el('#apFiles')
    el('[data-upload]').onclick=()=>{if(cleanSheet())file.click()}
    file.onchange=()=>actionable(el('[data-upload]'),()=>importBatch([...file.files]),notice).finally(()=>{file.value=''})
  }
  table.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const p=catalog.get(b.closest('tr').dataset.sku)
    if(b.hasAttribute('data-history'))return actionable(b,async()=>{
      const history=await backend('movements',{sku:p.sku})
      dialog('Movimientos de '+p.sku,history.map(item=>`<p>${new Date(item.created_at).toLocaleString('es-MX')} · ${item.direction===0?'Ajuste':item.direction===1?'Devolución':'Venta'} · ${(item.direction||1)*item.quantity} piezas · ${esc(item.actor)}</p>`).join('')||'<p>Sin movimientos.</p>')
    },toast)
    detail(p,b.hasAttribute('data-variant'))
  }
  draw()
  if(ctx.key==='new'&&canStock&&!prices)detail(null)
}
