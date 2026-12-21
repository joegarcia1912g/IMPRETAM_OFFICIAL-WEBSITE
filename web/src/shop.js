import { $, $$, i, read, store, esc, toast, modal, jump, download } from './common'
import { appBy, picture } from './catalog'
import { analyzeSTL } from './printRate'
import { amount, cost, colors, starter, states } from './tariff'
import { stl } from './export'
import { queueModel } from './modelImport'
import './shop.css'
import { mountCatalog } from './storeCatalog'

export const pages = {
  tienda: 'Catálogo',
  archivos: 'Mis archivos 3D',
  carrito: 'Carrito',
  checkout: 'Finalizar pedido',
  pedidos: 'Mis pedidos',
  pedido: 'Detalle del pedido',
  taller: 'Panel del taller',
}
const money = (n) => (n / 100).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
const metric = (f) =>
  f.size.map((x) => +x.toFixed(1)).join(' × ') + ' mm · ' + Number(f.volume.toFixed(2)) + ' cm³'
const payment = (p) => (p === 'mp' ? 'Mercado Pago' : 'Stripe')
let session, connecting
async function api(path, payload, binary = false, meta) {
  if (location.protocol === 'file:')
    throw Error('Abre la tienda en línea para gestionar archivos y pedidos.')
  const file = payload instanceof Blob
  const r = await fetch('/api/' + path, {
    headers: {
      'X-Impretam': '1',
      ...(meta ? { 'X-Model': meta.toString() } : {}),
      'Content-Type': file ? 'application/octet-stream' : 'application/json',
    },
    method: payload ? 'POST' : 'GET',
    body: payload ? (file ? payload : JSON.stringify(payload)) : undefined,
  })
  if (binary && r.ok) return r.blob()
  if (!r.headers.get('content-type')?.includes('application/json'))
    throw Error('La tienda requiere la versión en línea de IMPRETAM.')
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'No pudimos completar la solicitud.')
  return data
}
function getSession(refresh = false) {
  if (!connecting && (refresh || !session))
    connecting = api('shop')
      .then((r) => {
        session = r
        updateCart()
        return r
      })
      .finally(() => (connecting = null))
  return connecting || Promise.resolve(session)
}
export function initShop() {
  if (location.protocol !== 'file:') getSession().catch(() => {})
  window.addEventListener('storage', updateCart)
}
const bucket = () => 'carrito.' + session.account
const items = () => (session ? read(bucket(), []) : [])
const count = () => items().reduce((n, x) => n + x.qty, 0)
function save(rows) {
  if (!store(bucket(), rows))
    throw Error('Habilita el almacenamiento en tu navegador para usar el carrito.')
  updateCart()
}
export function updateCart() {
  const badge = $('.cartLink b')
  if (!badge) return
  badge.hidden = !count()
  badge.textContent = count() > 99 ? '99+' : String(count())
}
function summary(lines, mode, r) {
  const { prints, ship, total } = amount(lines, mode, r)
  return `<div class="soTotals"><p>Impresión <b>${money(prints)}</b></p><p>${mode === 'envio' ? 'Envío nacional' : 'Recoger en el taller'}<b>${ship ? money(ship) : 'Sin costo'}</b></p><p>Total MXN <strong>${money(total)}</strong></p></div>`
}
function option(values, current) {
  return values.map((v) => `<option ${v === current ? 'selected' : ''}>${esc(v)}</option>`).join('')
}
function mini(f) {
  return `<div class="soMini">${f.preview && /^data:image\/(png|webp);base64,[a-z0-9+/=]+$/i.test(f.preview) ? `<img alt="" src="${f.preview}">` : appBy(f.kind) && f.kind !== 'stl' ? picture(appBy(f.kind).img) : i('Box', 32)}</div>`
}
function thumbnail() {
  try {
    const src = $('.canvas canvas')
    if (!src?.width) return ''
    const c = document.createElement('canvas')
    c.width = 180
    c.height = 145
    const ratio = Math.min(180 / src.width, 145 / src.height)
    const w = src.width * ratio,
      h = src.height * ratio
    c.getContext('2d').drawImage(src, (180 - w) / 2, (145 - h) / 2, w, h)
    return c.toDataURL('image/webp', 0.75)
  } catch {
    return ''
  }
}
const demo = () =>
  `<p class="soDemo">${i('CircleHelp', 16)}<span><b>Modo de prueba.</b> Los precios son de ejemplo. No se cobrará ni se enviará el pedido a producción.</span></p>`
const buying = (f, r) => `<div class="soForm">
 <div class="soTwo"><label>Material<select name="mat">${option(['PLA', 'PETG'], f.mat)}</select></label><label>Color<select name="color">${option(colors, f.color)}</select></label></div>
 <div class="soTwo"><label>Cantidad<input name="qty" type="number" inputmode="numeric" value="${f.qty}" min="1" max="50" required></label><div class="soLinePrice"><small>Subtotal MXN</small><strong id="sub">${money(cost(f, r))}</strong></div></div>
 <small id="formula"></small></div>`
const notice = (d, e) => {
  const target = $('.soError', d)
  if (target) target.textContent = e.message
  else toast(e.message)
}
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
async function selectPrint(meta, blob) {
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
const go = (k) => jump('#' + k)
const path = (page, label, icon, cls = 'linebtn') =>
  `<a href="#${page}" class="${cls}">${i(icon, 17)}${label}</a>`
const blank = (label, txt, ref = 'tienda', cta = 'Explorar tienda') =>
  `<div class="soCard soEmpty">${i('Package', 40)}<h2>${label}</h2><p>${txt}</p>${path(ref, cta, 'ArrowRight', 'btn')}</div>`
export function shop(root, page, key, tools) {
  let dead = false
  root.innerHTML = `<div class="wrap page soWrap"><a class="back" href="#inicio">${i('ArrowLeft', 16)} Inicio</a><div class="soTop"><h1>${pages[page]}</h1><nav id="shopNav"></nav></div><div id="soBody"><p>Abriendo el taller…</p></div></div>`
  const body = $('#soBody')
  function view() {
    if (dead) return
    const routes = [
      ['tienda', 'Catálogo', 'Store'],
      ['archivos', 'Mis archivos', 'FileUp'],
      ['carrito', 'Carrito', 'ShoppingCart'],
      ['pedidos', 'Mis pedidos', 'ClipboardList'],
    ]
    if (session?.admin) routes.push(['taller', 'Taller', 'Settings2'])
    $('#shopNav').innerHTML = routes
      .filter(([p]) => p !== page && !(page === 'tienda' && ['archivos', 'carrito'].includes(p)))
      .map((a) => path(...a))
      .join('')
    renderShop().catch(fail)
  }
  function fail(e) {
    if (!dead)
      body.innerHTML = `<div class="soCard"><p>${esc(e.message)}</p><a class="btn" href="https://impretam-taller-mx.impretam0.chatgpt.site/${page}">Abrir tienda en línea</a></div>`
  }
  async function renderShop() {
    const rates = session?.rates || starter
    if (page === 'tienda') {
      mountCatalog(body, key, tools.term)
      return
    }
    if (page === 'archivos') {
      body.innerHTML = `<div class="soCard soUploader">
    <label class="soDrop">${i('CloudUpload', 34)}<b>Elige o arrastra tu modelo</b><small>STL · 3MF · OBJ</small><input id="myFile" aria-label="Subir archivo 3D" type="file"></label>
    <div><h2>Editar e imprimir</h2><p>Elige un archivo para abrirlo en el visor y ajustar su tamaño y orientación. Pulsa <b>Imprimir</b> para cotizarlo o guardar una copia en tu cuenta.</p>
    <div class="soActions"><button class="textbutton" id="soProject">${i('FolderOpen', 16)} Abrir proyecto .impretam</button></div>
    <small class="soFine">Hasta 24 MB por archivo o 32 MB para STL en el visor.</small></div></div>
    <div class="soTop"><h2>Modelos guardados</h2></div><div id="personal"></div>`
      const file = $('#myFile')
      file.onchange = () => {
        if (file.files[0]) {
          queueModel(file.files[0])
          go('crear/stl')
        }
        file.value = ''
      }
      $('#soProject').onclick = tools.pickProject
      const pane = $('#personal')
      if (!session) {
        pane.innerHTML = '<p>Abre el sitio en línea para acceder a tus archivos guardados.</p>'
        return
      }
      const files = await api('files')
      if (dead) return
      pane.innerHTML = files.length
        ? files
            .map(
              (
                f,
                j,
              ) => `<div class="soCard soFile">${mini(f)}<div><b>${esc(f.name)}</b><small>${metric(f)} · ${(f.bytes / 1e6).toFixed(2)} MB</small></div><div class="soActions">
   ${[['print', 'Imprimir', 'ShoppingCart'], ['open', 'Editar', 'Pencil'], ['dl', 'STL', 'Download'], ...(!f.locked ? [['del', 'Eliminar', 'Trash2']] : [])].map(([k, t, ic]) => `<button data-item="${j}" data-do="${k}" class="${k === 'print' ? 'btn' : 'linebtn'}">${i(ic, 16)} ${t}</button>`).join('')}</div></div>`,
            )
            .join('')
        : blank(
            'Tus STL aparecerán aquí',
            'Cuando tengas lista tu pieza, pulsa Imprimir y elige Solo guardar STL.',
            'crear/stl',
            'Abrir visor',
          )
      for (const b of $$('[data-do]', pane))
        b.onclick = async () => {
          const f = files[b.dataset.item],
            action = b.dataset.do
          if (action === 'print') return selectPrint(f)
          if (action === 'del') {
            if (items().some((row) => row.id === f.id))
              return toast('Quita primero el modelo del carrito.')
            const d = modal(
              '¿Eliminar el archivo?',
              `<p>Se eliminará ${esc(f.name)} de tu cuenta. Conserva una copia si la necesitas.</p><div class="end"><button class="linebtn" id="keep">Cancelar</button><button class="btn" id="deleteFile">Eliminar</button></div>`,
            )
            $('#keep', d).onclick = () => d.close()
            $('#deleteFile', d).onclick = async () => {
              try {
                await api('files/' + f.id + '/remove', {})
                d.close()
                view()
              } catch (e) {
                toast(e.message)
              }
            }
            return
          }
          b.disabled = true
          try {
            const file = await fileOf(f)
            if (dead) return
            if (action === 'dl') download(file, file.name)
            else if (f.kind === 'flexi') tools.modelPicker(file)
            else {
              queueModel(file)
              go('crear/stl')
            }
          } catch (e) {
            toast(e.message)
          } finally {
            b.disabled = false
          }
        }
      return
    }
    if (!session) throw Error('Inicia sesión en la tienda para ver el pedido.')
    if (page === 'carrito' || page === 'checkout') return checkout(body, page, rates, view)
    if (page === 'taller' && !session.admin)
      throw Error('Esta sección está disponible solo para IMPRETAM.')
    if (page === 'pedido') return detail(body, key, view)
    if (page === 'taller') adminForm(body, view)
    const orders = await api('orders' + (page === 'taller' ? '?all=1' : ''))
    if (dead) return
    body.insertAdjacentHTML(
      'beforeend',
      orders.length
        ? orders
            .map(
              (o) =>
                `<a class="soCard soFile" href="#pedido/${o.id}">${i('Package', 27)}<div><b>${folio(o)} · ${esc(o.details.name)}</b><small>${new Date(o.created).toLocaleString('es-MX')} · ${states[o.state]}</small></div><strong>${money(o.total)}</strong>${i('ChevronRight', 17)}</a>`,
            )
            .join('')
        : blank(
            'Aún no hay pedidos',
            'Los pedidos y su estado aparecerán aquí cuando termines una compra.',
          ),
    )
  }
  if (page === 'tienda') {
    view()
  } else getSession(true).catch(() => {}).finally(view)
  return () => {
    dead = true
  }
}
async function fileOf(f) {
  return new File(
    [await api('files/' + f.id, null, true)],
    f.name.replace(/\.(stl|3mf|obj)$/i, '') + '.stl',
    { type: 'model/stl' },
  )
}
const folio = (o) => 'IMP-' + o.id.slice(0, 8).toUpperCase()

function checkout(body, page, r, view) {
  const rows = items()
  if (!rows.length) {
    body.innerHTML = blank(
      'Tu carrito está vacío',
      'Personaliza una pieza o sube un modelo y elige Imprimir.',
    )
    return
  }
  const cart = page === 'carrito'
  let mode = read('entrega', 'recoger')
  const ticket = crypto.randomUUID()
  const methods = ['mp', 'stripe'].filter((p) => !r.active || session.providers[p])
  const list = rows
    .map(
      (
        f,
        j,
      ) => `<div class="soCard soRow"><div class="soHead">${mini(f)}<div><b>${esc(f.name)}</b><small>${metric(f)}</small><small>${esc(f.mat)} · ${esc(f.color)}${f.nfc ? ' · Tag NFC' : ''} · ${money(cost({ ...f, qty: 1 }, r))} c/u</small></div></div>
 <div class="soCount">${cart ? `<div><button type="button" data-minus="${j}" aria-label="Restar una pieza" ${f.qty === 1 ? 'disabled' : ''}>${i('Minus', 16)}</button><b>${f.qty}</b><button type="button" data-more="${j}" aria-label="Sumar una pieza" ${f.qty >= 50 ? 'disabled' : ''}>${i('Plus', 16)}</button></div>` : `<span>${f.qty} ×</span>`}<strong>${money(cost(f, r))}</strong>${cart ? `<button type="button" data-remove="${j}" aria-label="Quitar del carrito">${i('Trash2', 17)}</button>` : ''}</div></div>`,
    )
    .join('')
  const shipping = `<div class="soTwo">${[
    ['recoger', 'Recoger en taller', 'Store'],
    ['envio', 'Envío a domicilio', 'Truck'],
  ]
    .map(
      ([v, text, ic]) =>
        `<label class="soOption"><input type="radio" name="mode" value="${v}" ${mode === v ? 'checked' : ''}>${i(ic, 18)} ${text}</label>`,
    )
    .join('')}</div>`
  body.innerHTML = `<form class="soForm soCheckout">
 <div>${
   cart
     ? list + path('tienda', 'Seguir comprando', 'Plus', 'textbutton')
     : `<div class="soCard"><h2>¿Quién recibe?</h2><div class="soTwo"><label>Nombre<input name="buyer" required autocomplete="name" maxlength="70" placeholder="Nombre completo"></label><label>Celular<input type="tel" name="phone" required inputmode="tel" maxlength="22" autocomplete="tel" placeholder="10 dígitos"></label></div>
 <h3>Entrega</h3>${shipping}
 <div id="address"><label>Código postal<input inputmode="numeric" name="cp" pattern="[0-9]{5}" maxlength="5" autocomplete="postal-code"></label><label>Dirección de entrega<textarea name="address" placeholder="Calle, número, colonia, ciudad y estado" autocomplete="street-address" maxlength="220"></textarea></label></div>
 <label>Indicaciones opcionales<textarea maxlength="300" name="note" placeholder="Colores, acabado o detalles de entrega"></textarea></label>
 <h3>Forma de pago</h3><div class="soTwo">${methods.map((p, j) => `<label class="soOption"><input type="radio" name="provider" value="${p}" ${!j ? 'checked' : ''}>${i('CreditCard', 18)} ${payment(p)}</label>`).join('')}</div>
 <small>${r.active ? 'El pago se realiza en la página del proveedor que elijas.' : 'La prueba guarda tu elección sin abrir un cobro. Usa datos de ejemplo.'}</small>
 </div>`
 }</div>
 <aside class="soCard"><h2>Resumen del pedido</h2>
 ${cart ? shipping : list}
 <div id="grand"></div>
 ${r.active ? '' : demo()}
 ${cart ? '' : `<p class="soFine">Al confirmar compartes los archivos y datos de este pedido con IMPRETAM. Las piezas del pedido quedarán guardadas en el historial.</p>`}
 <div class="soError" role="alert"></div>
 <button type="submit" class="btn">${cart ? 'Continuar al checkout' : r.active ? 'Continuar al pago' : 'Confirmar pedido de prueba'} ${i('ArrowRight', 17)}</button>
 ${cart ? '' : path('carrito', 'Volver al carrito', 'ArrowLeft', 'textbutton')}</aside></form>`
  const form = $('form', body)
  function update() {
    mode = form.elements.mode.value
    store('entrega', mode)
    if (!cart) {
      $('#address').hidden = mode !== 'envio'
      form.elements.cp.required = form.elements.address.required = mode === 'envio'
      form.elements.cp.disabled = form.elements.address.disabled = mode !== 'envio'
    }
    $('#grand').innerHTML = summary(rows, mode, r)
  }
  for (const node of $$('input[name=mode]', body)) node.onchange = update
  update()
  for (const btn of $$('[data-more],[data-minus],[data-remove]', body))
    btn.onclick = () => {
      const { more, minus, remove } = btn.dataset
      if (remove !== undefined) rows.splice(+remove, 1)
      else rows[+(more ?? minus)].qty += more !== undefined ? 1 : -1
      save(rows)
      view()
    }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (cart) return go('checkout')
    if (form.inert) return
    const data = Object.fromEntries(new FormData(form))
    const p = {
      ...data,
      name: data.buyer,
      mode,
      ticket,
      test: !r.active,
      total: amount(rows, mode, r).total,
      lines: rows.map(({ id, mat, color, qty }) => ({ id, mat, color, qty })),
    }
    form.inert = true
    try {
      const result = await api('orders', p)
      if (JSON.stringify(rows) === JSON.stringify(items())) save([])
      go('pedido/' + result.id)
      if (result.state === 'pending') await pay(result.id)
    } catch (e) {
      notice(body, e)
    } finally {
      form.inert = false
    }
  }
}
async function pay(id) {
  const { url } = await api('orders/' + id + '/pay', {})
  if (new URL(url).protocol !== 'https:') throw Error('Revisa el enlace del pedido.')
  location.assign(url)
}
async function detail(body, key, view) {
  const ref = 'orders/' + key
  let o = await api(ref)
  const f = o.details
  let warning = ''
  if (o.state === 'pending') {
    try {
      o = await api(ref + '/verify', {})
    } catch (e) {
      warning = e.message
    }
  }
  const next = {
    paid: 'printing',
    printing: 'ready',
    ready: f.mode === 'envio' ? 'sent' : 'done',
    sent: 'done',
  }[o.state]
  body.innerHTML = `<div class="soCheckout"><section class="soCard">
 <div class="soActions">${i(o.state === 'pending' ? 'CreditCard' : 'CircleCheck', 28)}<h2>${folio(o)}</h2><span class="soPill">${states[o.state]}</span></div>
 ${o.state === 'demo' ? demo() : ''}
 <p>${esc(f.name)} · ${esc(f.phone)}<br>${f.mode === 'envio' ? esc(f.address) + ' · CP ' + esc(f.cp) : 'Recoger en taller'}<br>${esc(f.note)}</p>
 ${f.items.map((line, j) => `<div class="soRow"><div><b>${line.qty} × ${esc(line.name)}</b><small>${metric(line)} · ${line.mat} · ${esc(line.color)}</small><small>${esc(line.finish)}</small></div><button class="linebtn" data-dl="${j}">${i('Download', 16)} STL</button></div>`).join('')}</section>
 <aside class="soCard"><h2>${payment(o.provider)}</h2>${summary(f.items, f.mode, f.rates)}
 <div class="soError" role="alert">${esc(warning)}</div>
 ${o.state === 'pending' ? `<button id="payNow" class="btn">Ir al pago ${i('ArrowUpRight', 16)}</button><button class="linebtn" id="verify">Verificar pago</button>` : ''}
 ${session.admin && next ? `<button id="advance" class="btn">Cambiar a «${states[next]}»</button>` : ''}
 ${path('pedidos', 'Mis pedidos', 'ClipboardList', 'linebtn')}
 <a class="textbutton" href="https://wa.me/528334318725?text=${encodeURIComponent('Hola IMPRETAM, quiero consultar mi pedido ' + folio(o))}" rel="noopener noreferrer" target="_blank">${i('MessageCircle', 17)} Consultar por WhatsApp</a>
 <a class="textbutton" href="mailto:impretam3d@gmail.com?subject=${folio(o)}">impretam3d@gmail.com</a>
 </aside></div>`
  for (const b of $$('[data-dl]', body))
    b.onclick = async () => {
      try {
        const file = await fileOf(f.items[b.dataset.dl])
        download(file, file.name)
      } catch (e) {
        notice(body, e)
      }
    }
  if ($('#payNow', body)) {
    $('#verify', body).onclick = view
    $('#payNow', body).onclick = async (e) => {
      const b = e.currentTarget
      b.disabled = true
      try {
        await pay(key)
      } catch (e) {
        notice(body, e)
      } finally {
        b.disabled = false
      }
    }
  }
  if ($('#advance', body))
    $('#advance', body).onclick = async () => {
      try {
        await api(ref + '/status', { state: next })
        view()
      } catch (e) {
        notice(body, e)
      }
    }
}
function adminForm(body, view) {
  const r = session.rates
  body.innerHTML = `<form id="soPrices" class="soCard soForm"><h2>Tarifas de impresión · MXN</h2>
 <p>El precio se calcula con el volumen del STL por pieza. Se aplica el mínimo, después el extra de NFC y al final un envío por pedido.</p>
 <div class="soRates">${Object.entries({
   pla: 'PLA / cm³',
   petg: 'PETG / cm³',
   minimum: 'Mínimo por pieza',
   nfc: 'Extra por NFC',
   ship: 'Envío nacional',
 })
   .map(
     ([k, t]) =>
       `<label>${t}<input type="number" name="${k}" min="0" step=".01" max="100000" value="${r[k]}" required></label>`,
   )
   .join('')}</div>
 <p>${['stripe', 'mp'].map((k) => payment(k) + (session.providers[k] ? ' · configurado' : ' · sin conectar')).join(' &nbsp; / &nbsp; ')}</p>
 <label class="soOption"><input type="checkbox" name="active" ${r.active ? 'checked' : ''} ${!session.providers.stripe && !session.providers.mp ? 'disabled' : ''}>Activar pagos con estas tarifas</label>
 ${r.active ? '' : demo()}<div class="soError" role="alert"></div><button class="btn">${i('Save', 16)}Guardar tarifas</button></form><div class="soTop"><h2>Pedidos del taller</h2></div>`
  const form = $('#soPrices')
  form.onsubmit = async (e) => {
    e.preventDefault()
    const values = Object.fromEntries(Array.from(new FormData(form), ([k, v]) => [k, Number(v)]))
    values.active = form.elements.active.checked
    try {
      session = await api('shop', values)
      view()
      toast('Tarifas actualizadas')
    } catch (e) {
      notice(form, e)
    }
  }
}
