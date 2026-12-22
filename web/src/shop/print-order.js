import { $, i, esc, toast, modal, download } from '../shared/common.js'
import { analyzeSTL } from '../shared/print-rate.js'
import { cost } from '../shared/tariff.js'
import { stl, mf } from '../export/export.js'
import { api, getSession, items, save } from './session.js'
import { money, metric, mini, thumbnail, demo, buying, notice, go } from './shop-ui.js'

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
      palette.size > 1 ? () => mf(model, 'bambu') : null,
    )
  } catch (e) {
    modal(
      'Revisa tu modelo',
      `<p>${esc(e.message)}</p><a class="btn" href="#archivos">Abrir archivos</a>`,
    )
  }
}
export async function selectPrint(meta, blob, makeColorFile) {
  const original = meta.finish?.startsWith('Color del archivo original')
  const colorButton = makeColorFile
    ? '<button class="linebtn" id="savePrintColors" type="button">Descargar 3MF a color</button>'
    : ''
  const baseName = meta.name.replace(/\.(3mf|stl|obj|svg|png|jpe?g)$/i, '').replace(/[^\p{L}\d_-]/gu, '_')
  function attachColors(container) {
    if (!makeColorFile) return
    $('#savePrintColors', container).onclick = () => {
      try {
        download(makeColorFile(), baseName + '.3mf')
      } catch (e) {
        toast(e.message || 'Revisa el modelo antes de descargar.')
      }
    }
  }
  if (import.meta.env.MODE === 'production' && blob) {
    const dialog = modal(
      'Imprime con IMPRETAM',
      `<p>Descarga tu STL y ábrelo en el taller para cotizar la impresión en México. El archivo no se transfiere automáticamente.</p>
      <p class="soFine">${makeColorFile ? 'Tu diseño ya tiene colores. Comparte el 3MF con el taller para conservarlos.' : original ? 'Comparte también el archivo original con el taller para conservar los colores.' : 'El STL solo guarda la geometría.'}</p>
      <div class="end">${colorButton}<button class="linebtn" id="saveForPrint">Descargar STL</button>
      <a href="https://impretam-taller-mx.impretam0.chatgpt.site/#imprime" target="_blank" rel="noopener noreferrer" class="btn">Abrir taller</a></div>`,
    )
    attachColors(dialog)
    $('#saveForPrint', dialog).onclick = () => download(blob, baseName + '.stl')
    return
  }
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
  const fixed = original || makeColorFile || meta.kind !== 'stl'
  const f = { ...meta, mat: meta.mat === 'PETG' ? 'PETG' : 'PLA',
    color: fixed ? 'Como el diseño' : 'Negro', qty: 1 }
  const form = document.createElement('form')
  form.className = 'soPrint'
  form.innerHTML = `<div class="soHead">${mini(f)}<div><b>${esc(f.name)}</b><small>${metric(f)}</small>${f.nfc ? '<small>Con tag NFC</small>' : ''}</div></div>
 ${buying(f, r)}
 <details class="colorReview" ${original || makeColorFile ? 'open' : ''}>
   <summary>${original ? 'Comparte el archivo original' : makeColorFile ? 'Envía el 3MF para conservar los colores' : 'Cómo enviar un modelo multicolor'}</summary>
   <p>Imprimimos en México con hasta 4 colores por capa. El STL que se guarda para el pedido no conserva la distribución de colores del 3MF u OBJ. Solicita una revisión antes de pagar.</p>
   <p>Envía el archivo original por WhatsApp. Para OBJ, incluye el MTL y las texturas en un ZIP. El archivo no se envía automáticamente.</p>
   ${colorButton}
   <a class="linebtn" href="https://wa.me/528334318725?text=${encodeURIComponent('Hola, IMPRETAM. Quiero revisar los colores de mi modelo y cotizar una impresión multicolor en México.')}" target="_blank" rel="noopener noreferrer">${i('MessageCircle',17)} Consultar por WhatsApp</a>
 </details>
 ${r.active ? '' : demo()}<p class="soFine">${blob ? 'Al guardar o agregar al carrito se sube una copia en STL a tu cuenta. ' : ''}El taller la recibirá cuando confirmes tu pedido. Los tonos en pantalla son aproximados.</p>
 <div class="soError" role="alert"></div><div class="end">${blob ? `<button type="button" id="soSave" class="linebtn">${i('CloudUpload', 17)} Solo guardar STL</button>` : ''}<button class="btn">${i('ShoppingCart', 17)} Agregar al carrito</button></div>`
  $('p', d).replaceWith(form)
  attachColors(form)
  const el = (k) => form.elements.namedItem(k)
  function update() {
    if (el('mat')) f.mat = el('mat').value
    if (el('color')) f.color = el('color').value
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
