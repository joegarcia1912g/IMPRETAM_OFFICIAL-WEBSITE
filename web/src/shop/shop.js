import { whatsapp } from '../shared/contact.js'
import { $, $$, i, esc, toast, modal, download } from '../shared/common.js'
import { starter, states } from '../shared/tariff.js'
import { queueModel } from '../editor/model-import.js'
import { mountCatalog } from '../catalog/store-catalog.js'
import { session, fileOf, api, getSession, items } from './session.js'
import { money, metric, mini, go, path, blank, folio } from './shop-ui.js'
import { selectPrint } from './print-order.js'
import { checkout } from './checkout.js'
import { detail, salesHistory } from './orders.js'
import { mountAccount } from './account.js'
import { adminForm } from './admin.js'
import { mountWholesale } from './wholesale.js'
import './shop.css'

import { fileStorage, pages, quoteOnly } from './pages.js'
export function shop(root, page, key, tools) {
  if (page === 'mayoreo') {
    root.innerHTML = '<div class="wrap page soWrap"><div id="soBody"></div></div>'
    mountWholesale($('#soBody', root), key)
    return
  }
  let dead = false
  const loading = page === 'tienda' ? '' : '<p>Abriendo el taller…</p>'
  root.innerHTML = `<div class="wrap page soWrap"><a class="back" href="#inicio">${i('ArrowLeft', 16)} Inicio</a><div class="soTop"><h1>${pages[page]}</h1><nav id="shopNav"></nav></div><div id="soBody">${loading}</div></div>`
  const body = $('#soBody')
  function view() {
    if (dead) return
    const routes = [
      ['tienda', 'Catálogo', 'Store'],
      ...(page === 'tienda' ? [['mayoreo/reventa', 'Emprende', 'Store']] : []),
      ['mayoreo', 'Mayoreo', 'Boxes'],
      ['archivos', 'Mis archivos', 'FileUp'],
      ['carrito', 'Carrito', 'ShoppingCart'],
      ['pedidos', 'Mis pedidos', 'ClipboardList'],
      ['cuenta', 'Mi cuenta', 'KeyRound'],
    ]
    if (session?.admin) routes.push(['taller', 'Taller', 'Settings2'])
    $('#shopNav').innerHTML = routes
      .filter(([p]) => p !== page && (p !== 'mayoreo' || page === 'tienda') &&
        !(page === 'tienda' && ['archivos', 'carrito'].includes(p)))
      .map((a) => path(...a))
      .join('')
    renderShop().catch(fail)
  }
  function fail(e) {
    if (!dead)
      body.innerHTML = `<div class="soCard"><p>${esc(e.message)}</p><button type="button" class="btn" id="retryShop">Reintentar</button> <a class="linebtn" href="#tienda">Abrir catálogo</a></div>`
    if (!dead) $('#retryShop', body).onclick = () => location.reload()
  }
  async function renderShop() {
    const rates = session?.rates || starter
    if (page === 'cuenta') return mountAccount(body, key, quoteOnly)
    if (page === 'tienda') {
      mountCatalog(body, key, tools.term)
      return
    }
    if (page === 'archivos') {
      body.innerHTML = `<div class="soCard soUploader">
    <label class="soDrop">${i('FolderOpen', 34)}<b>Elige o arrastra tu modelo</b><small>STL · 3MF · OBJ · ZIP</small><input id="myFile" aria-label="Abrir archivo 3D" type="file" accept=".stl,.3mf,.obj,.zip,.impretam"></label>
    <div><h2>Editar e imprimir</h2><p>Elige un archivo para ajustar su tamaño y orientación en el visor. Pulsa <b>Cotizar</b> para preparar una solicitud de precio. El taller debe confirmar la tarifa.</p>
    <div class="soActions"><button class="textbutton" id="soProject">${i('FolderOpen', 16)} Abrir proyecto .impretam</button></div>
    <small class="soFine">Visor hasta 160 MB para STL binario, 80 MB para 3MF, 180 MB para ZIP y 24 MB para OBJ. Cotización hasta 600 000 triángulos.</small></div></div>
    <div class="soTop"><h2>${quoteOnly ? 'En este dispositivo' : 'Modelos guardados'}</h2></div><div id="personal"></div>`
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
        pane.innerHTML = quoteOnly
          ? '<p>' + fileStorage + '</p>' + accountLink()
          : '<p>No pudimos cargar tus archivos del servidor. Vuelve a cargar la página.</p>'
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
            'Cuando tengas lista tu pieza, pulsa Cotizar y elige Solo guardar STL.',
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
              `<p>Se eliminará ${esc(f.name)} de Mis archivos en el servidor. Conserva una copia si la necesitas.</p><div class="end"><button class="linebtn" id="keep">Cancelar</button><button class="btn" id="deleteFile">Eliminar</button></div>`,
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
    if (quoteOnly && ['carrito', 'checkout'].includes(page)) return checkout(body, 'carrito', rates, view, key)
    if (quoteOnly) {
      body.innerHTML = `<div class="soCard"><h2>Consulta tu pedido</h2>
        <p>Si pediste por WhatsApp, consulta el estado en tu conversación con IMPRETAM. Esta versión pública no tiene historial de pedidos en línea.</p>
        <div class="soActions"><a class="btn" href="${whatsapp()}" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>${accountLink()}</div></div>`
      return
    }
    if (!session && page === 'carrito') {
      checkout(body, page, rates, view, key)
      body.insertAdjacentHTML('afterbegin', '<p role="status">Las impresiones de tu sesión no están disponibles ahora. Puedes seguir cotizando productos del catálogo.</p>')
      return
    }
    if (!session) throw Error('No pudimos conectar con la tienda.')
    if (page === 'carrito' || page === 'checkout') return checkout(body, page, rates, view, key)
    if (page === 'taller' && !session.admin)
      throw Error('Esta sección está disponible solo para IMPRETAM.')
    if (page === 'pedido') return detail(body, key, view)
    if (page === 'taller') adminForm(body, view)
    const orders = await api('orders' + (page === 'taller' ? '?all=1' : ''))
    if (dead) return
    if (page === 'pedidos') body.replaceChildren()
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
    if (page === 'pedidos' && !dead) await salesHistory(body, orders)
  }
  function accountLink() {
    return '<a class="linebtn" href="#cuenta">Opciones de cuenta</a>'
  }
  if (page === 'tienda' || quoteOnly) {
    view()
  } else getSession(true).catch(() => {}).finally(view)
  return () => {
    dead = true
  }
}
