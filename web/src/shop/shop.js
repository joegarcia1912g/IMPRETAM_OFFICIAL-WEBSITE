import { $, $$, i, esc, toast, modal, download } from '../shared/common.js'
import { starter, states } from '../shared/tariff.js'
import { queueModel } from '../editor/modelImport.js'
import { mountCatalog } from '../catalog/storeCatalog.js'
import { session, fileOf, api, getSession, items } from './session.js'
import { money, metric, mini, go, path, blank, folio } from './shopUi.js'
import { selectPrint } from './printOrder.js'
import { checkout } from './checkout.js'
import { detail } from './orders.js'
import { adminForm } from './admin.js'
import './shop.css'

export const pages = {
  tienda: 'Catálogo',
  archivos: 'Mis archivos 3D',
  carrito: 'Carrito',
  checkout: 'Finalizar pedido',
  pedidos: 'Mis pedidos',
  pedido: 'Detalle del pedido',
  taller: 'Panel del taller',
}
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
  }
  if (page === 'tienda') {
    view()
  } else getSession(true).catch(() => {}).finally(view)
  return () => {
    dead = true
  }
}
