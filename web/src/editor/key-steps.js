import { $, $$, i, esc } from '../shared/common.js'
import './keySteps.css'

const sections = {
  casita: [
    ['Llaves de casa', 'texto segunda fuente'],
    ['Argolla', 'orificio'],
    ['Medidas', 'ancho espesor relieve'],
  ],
  hotel: [
    ['Alojamiento', 'hotel'],
    ['Habitación', 'texto fuente'],
    ['Medidas', 'alto espesor relieve orificio'],
  ],
  medalla: [
    ['Premio', 'texto segunda fuente'],
    ['Cinta', 'cinta'],
    ['Medidas', 'diametro espesor relieve'],
  ],
  estrella: [
    ['Nombre', 'texto fuente'],
    ['Estrella', 'radio orificio'],
    ['Relieve', 'espesor relieve'],
  ],
  placa: [
    ['Placa', 'plantilla estado'],
    ['Matrícula', 'texto fuente'],
    ['Medidas', 'ancho espesor relieve aro orificio'],
  ],
  nombre: [
    ['Nombre', 'texto fuente'],
    ['Detalles', 'simbolo aro orificio'],
    ['Medidas', 'alto anchoMax borde espesor relieve'],
  ],
  mascota: [
    ['Forma', 'forma'],
    ['Datos', 'texto telefono fuente'],
    ['Medidas', 'ancho espesor relieve orificio'],
  ],
}

function plates(field) {
  const select = $('select', field)
  select.hidden = true
  field.querySelector('label').hidden = true
  const grid = document.createElement('div')
  grid.className = 'plateTypes'
  grid.setAttribute('role', 'group')
  grid.setAttribute('aria-label', 'Plantilla')
  for(const opt of select.options) {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.plate = opt.value
    b.innerHTML = '<span class="plateMini" aria-hidden="true"><b>MX-2026</b></span>' + esc(opt.text)
    b.onclick = () => {
      select.value = opt.value
      select.dispatchEvent(new Event('input', {bubbles:true}))
    }
    grid.append(b)
  }
  field.append(grid)
}

export function keySteps(id, p, nfc, initial, panel) {
  const list = $('#fields')
  const items = Array.from(list.children)
  const groups = [...sections[id], ['Colores', 'tinta fondo'], ['NFC opcional', '']]
  const cards = groups.map(([title, keys], j) => {
    const card = document.createElement('section')
    card.className = 'keyStep'
    card.innerHTML = `<button type="button" class="stepTitle" aria-controls="step-${j}"><span class="stepNum">${j+1}</span><span>${title}<small></small></span>${i('ChevronDown',16)}</button><div class="stepBody" id="step-${j}"></div>`
    const body = $('.stepBody', card)
    if (!keys) body.append(panel)
    else for(const key of keys.split(' ')) {
      const el = items.find(e => e.dataset.field === key)
      if(!el) continue
      if(key === 'plantilla') plates(el)
      body.append(el)
    }
    $('.stepTitle',card).onclick=()=>open(j)
    return card
  })
  // Preserve any controls introduced by a later model revision.
  for(const el of items) if(el.parentNode === list) $('.stepBody',cards[2]).append(el)
  list.replaceChildren(...cards)
  const actions = document.createElement('div')
  actions.className='stepNav'
  actions.innerHTML='<button type="button" class="linebtn" id="stepBack">Atrás</button><button type="button" class="btn" id="stepNext"></button>'
  list.append(actions)
  const next=$('#stepNext'), back=$('#stepBack')
  let current=0
  function update() {
    const text = p.texto?.trim() || 'Sin texto'
    const tag = p.nfc ? 'Ø '+p.nfcDiametro+' mm · '+(p.nfcTipo==='interno'?'Interior':'Adhesivo') : 'Sin etiqueta'
    const chosen=k=>$('#f-'+k)?.selectedOptions[0]?.text || ''
    const summary = {
      casita: [[text, p.segunda].filter(Boolean).join(' · '), 'Ø ' + p.orificio + ' mm'],
      hotel: [p.hotel?.trim() || 'Sin alojamiento', text],
      medalla: [[text, p.segunda].filter(Boolean).join(' · '), p.cinta + ' mm'],
      estrella: [text, p.radio + ' mm de radio'],
      placa: [[chosen('plantilla'),p.estado].filter(Boolean).join(' · '),text],
      mascota: [chosen('forma'),text],
      nombre: [text, [p.simbolo!=='ninguno' && chosen('simbolo'),chosen('aro')].filter(Boolean).join(' · ')],
    }[id]
    const size = id === 'estrella' ? p.relieve + ' mm de relieve'
      : id === 'medalla' ? 'Ø ' + p.diametro + ' mm'
      : (p.ancho || p.alto)+' mm de '+(p.ancho?'ancho':'alto')
    summary.push(size, '', tag)
    for(const [j,card] of cards.entries()){
      const label=$('.stepTitle small',card)
      if(j===3) {
        if(!label.children.length) label.innerHTML='<em></em><em></em>'
        label.children[0].style.background=p.tinta
        label.children[1].style.background=p.fondo
      } else label.textContent=summary[j]
    }
    for (const b of $$('[data-plate]',list)) b.setAttribute('aria-pressed', String(b.dataset.plate===p.plantilla))
    const hole=$('[data-field="orificio"]',list)
    if(hole) hole.hidden=p.aro==='ninguno'
    next.disabled=current===4 && $('#export').disabled
  }
  function open(j,scroll=true) {
    current=j
    for(const [k,card] of cards.entries()){
      $('.stepTitle',card).setAttribute('aria-expanded',String(k===j))
      $('.stepBody',card).hidden=k!==j
      $('.stepNum',card).innerHTML=k<j?i('Check',15):String(k+1)
      card.classList.toggle('past', k<j)
    }
    if(j!==4) nfc.reveal()
    else if(p.nfc) nfc.aim('back')
    back.disabled=j===0
    next.textContent=j===4?'Exportar':'Siguiente · '+groups[j+1][0]
    update()
    if(scroll) {
      const btn=$('.stepTitle',cards[j])
      btn.focus({preventScroll:true})
      if (innerWidth<=790) btn.scrollIntoView({block:'start'})
      else list.scrollTop = j===0 ? 0 : cards[j].offsetTop
    }
  }
  back.onclick=()=>open(current-1)
  next.onclick=()=>current===4 ? $('#export').click() : open(current+1)
  open(initial,false)
  if(initial) list.scrollTop=cards[initial].offsetTop
  return update
}
