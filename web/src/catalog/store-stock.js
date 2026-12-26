import { catalogState, originalSku } from './catalog-pricing.js'
import { normalizeProduct, preparePart, sections } from './products.js'
import { esc } from '../shared/common.js'

export const placeholder = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><g fill="none" stroke="#7254c7" stroke-width="3" stroke-linejoin="round"><path d="m60 13 34 19v37L60 87 26 69V32zM26 32l34 19 34-19M60 51v36M43 22l34 19v14"/></g></svg>')

export function storeSections(){
  const current = catalogState()
  return current?.categories?.map(c=>{
    const base=sections.find(([id])=>id===c.id)
    return [c.id,c.label,base?.[2]||'Ver la colección',base?.[3]||'Boxes']
  }) || sections
}

export function originalParts(parts) {
  if (!catalogState()) return parts
  return parts.flatMap(p=>{
    if (!p.options.length) return originalSku(p.sku)?[p]:[]
    const options=p.options.filter(o=>originalSku(o.sku))
    if (!options.length) return []
    return [options.length===p.options.length?p:preparePart({...p,options})]
  })
}

export function customProducts() {
  const groups = new Map(), state = catalogState()
  if (!state) return []
  for (const row of state.items.values()) {
    const key=row.family ? JSON.stringify([row.category,row.family,row.digital]) : row.sku
    const list=groups.get(key)||[]
    list.push({
      ...row,
      spec: row.spec || (row.digital ? 'Archivo digital' : 'Producto físico'),
      info: row.info || '',
    })
    groups.set(key,list)
  }
  return [...groups.values()].map(rows=>{
    const first=rows[0]
    const options=first.family?rows.map(p=>({...p,label:p.variant||p.name})):[]
    // Only category and family apply to every variant. Keep all other terms on their own SKU.
    const base = normalizeProduct((options.length
      ? [first.category, first.family]
      : [first.category, first.name, first.spec, first.info, first.sku]).join(' '))
    const variants=options.map(o=>normalizeProduct([o.sku,o.label,o.name,o.spec,o.info].join(' ')))
    return {...first, dynamic:true, options, variants, base, term:first.sku, models:[],
      family:first.family||'', featured:rows.some(r=>r.featured) }
  })
}

export function stateText(item) {
  if (item?.state === 'soldout' || (item?.stock===0 && item.state!=='preorder')) return 'Agotado'
  if (item?.state === 'preorder') return 'Preventa'
  if (item?.stock!=null) return item.stock+(item.stock===1?' disponible':' disponibles')
  return ''
}

export function mountNotify(root,item) {
  root.replaceChildren()
  if (import.meta.env?.MODE === 'production' || item.digital || stateText(item)!=='Agotado') return
  root.innerHTML=`<details><summary>Avísame cuando vuelva</summary>
    <form><label>Correo electrónico<input type="email" required maxlength="200" autocomplete="email"></label>
      <label><input type="checkbox" required> Acepto recibir un aviso cuando vuelva a haber existencias de ${esc(item.sku)}.</label>
      <button class="linebtn">Solicitar aviso</button><p role="status"></p>
    </form></details>`
  const form=root.querySelector('form')
  form.onsubmit=async e=>{
    e.preventDefault()
    const button=form.querySelector('button'), status=form.querySelector('[role=status]')
    button.disabled=true
    try {
      const r=await fetch('/api/products/notify',{method:'POST',headers:{'Content-Type':'application/json','X-Impretam':'1'},
        body:JSON.stringify({sku:item.sku,email:form.querySelector('[type=email]').value.trim(),consent:form.querySelector('[type=checkbox]').checked})})
      const result=await r.json()
      if(!r.ok||!result.success)throw Error(result.error||'No se pudo registrar el aviso.')
      form.replaceChildren(status);status.textContent='Solicitud registrada. Usaremos el correo solo para este aviso.'
    }catch(err){status.textContent=err instanceof SyntaxError?'Inténtalo de nuevo más tarde.':err.message;button.disabled=false}
  }
}
