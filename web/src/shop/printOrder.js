import { $, i, esc, toast, modal } from '../shared/common.js'
import { analyzeSTL } from '../shared/printRate.js'
import { cost } from '../shared/tariff.js'
import { stl } from '../export/export.js'
import { api, getSession, items, save } from './session.js'
import { money, metric, mini, thumbnail, demo, buying, notice, go } from './shopUi.js'

async function upload(blob, meta) {
  const qs = new URLSearchParams({
    name: meta.name.slice(0, 88),
    kind: meta.kind,
    nfc: meta.nfc ? '1' : '0',
    finish: (meta.finish || '').slice(0, 210),
  })
  return api('files', blob, false, qs)
}
export async function orderPrint(model, meta) {
  try {
    const blob = stl(model)
    const data = analyzeSTL(await blob.arrayBuffer())
    const palette = new Set()
    model.traverse((m) => {
      if (m.isMesh && m.material?.color && palette.size < 8)
        palette.add('#' + m.material.color.getHexString())
    })
    selectPrint(
      {
        ...data,
        ...meta,
        preview: thumbnail(),
        finish: [meta.finish, ...palette].filter(Boolean).join(' · ').slice(0, 210),
      },
      blob,
    )
  } catch (e) {
    modal(
      'Revisa tu modelo',
      `<p>${esc(e.message)}</p><a class="btn" href="#archivos">Abrir archivos</a>`,
    )
  }
}
export async function selectPrint(meta, blob) {
  const d = modal('Pedir impresión', `<p>Calculando tu impresión…</p>`)
  let r
  try {
    r = (await getSession(true)).rates
  } catch (e) {
    d.innerHTML = `<p>${esc(e.message)}</p><div class="end"><button class="linebtn" id="leave">Volver</button><a href="https://impretam-taller-mx.impretam0.chatgpt.site/tienda" class="btn">Ir a la tienda</a></div>`
    $('#leave', d).onclick = () => d.close()
    return
  }
  if (!d.open) return
  const f = { ...meta, mat: 'PLA', color: meta.kind === 'stl' ? 'Negro' : 'Como el diseño', qty: 1 }
  const form = document.createElement('form')
  form.className = 'soPrint'
  form.innerHTML = `<div class="soHead">${mini(f)}<div><b>${esc(f.name)}</b><small>${metric(f)}</small>${f.nfc ? '<small>Con tag NFC</small>' : ''}</div></div>
 ${buying(f, r)}
 ${r.active ? '' : demo()}<p class="soFine">${blob ? 'Al guardar o agregar al carrito se sube una copia en STL a tu cuenta. ' : ''}El taller la recibirá cuando confirmes tu pedido. Indica los colores especiales en el checkout.</p>
 <div class="soError" role="alert"></div><div class="end">${blob ? `<button type="button" id="soSave" class="linebtn">${i('CloudUpload', 17)} Solo guardar STL</button>` : ''}<button class="btn">${i('ShoppingCart', 17)} Agregar al carrito</button></div>`
  $('p', d).replaceWith(form)
  const el = (k) => form.elements.namedItem(k)
  function update() {
    f.mat = el('mat').value
    f.color = el('color').value
    f.qty = Number(el('qty').value)
    $('#sub', d).textContent = form.checkValidity() ? money(cost(f, r)) : '—'
    $('#formula', d).textContent =
      money((f.mat === 'PLA' ? r.pla : r.petg) * 100) +
      '/cm³ · Mínimo ' +
      money(r.minimum * 100) +
      ' por pieza' +
      (f.nfc ? ' · NFC +' + money(r.nfc * 100) : '')
  }
  form.oninput = update
  update()
  let done = meta.id
  async function confirm(add) {
    if (form.inert) return
    form.inert = true
    $('.soError', d).textContent = blob && !done ? 'Guardando tu archivo…' : ''
    try {
      if (add && items().length >= 12) throw Error('Puedes pedir hasta 12 modelos distintos a la vez.')
      if (!done) done = (await upload(blob, f)).id
      if (add) save([...items(), { ...f, id: done }])
      d.close()
      if (!add) {
        go('archivos')
        toast('STL guardado en Mis archivos')
      } else {
        go('carrito')
        toast('Agregado al carrito')
      }
    } catch (e) {
      notice(d, e)
    } finally {
      form.inert = false
    }
  }
  if (blob) $('#soSave', d).onclick = () => confirm(false)
  form.onsubmit = (e) => {
    e.preventDefault()
    confirm(true)
  }
}
