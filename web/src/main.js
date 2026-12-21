import './app/style.css'
import { nav, closeNav, logo } from './app/navigation.js'
import { pickProject, openProject } from './editor/projectFile.js'
import { shop, pages } from './shop/shop.js'
import { initShop } from './shop/session.js'
import {
  $,
  i,
  store,
  norm,
  toast,
  favs,
  jump,
  modal,
  cleanImg,
} from './shared/common.js'
import { apps, cats, chips, appBy, cards } from './tools/catalog.js'
import { edit, projects, openImg } from './editor/editor.js'
import { flex } from './flex/flex.js'
import { modelPicker } from './editor/modelPicker.js'
import { mountCosts } from './tools/costs.js'
import { mountLearn } from './tools/learn.js'
import { help, faq } from './app/help.js'
const root = $('#app')
import { storefront, findAnything } from './catalog/storefront.js'
import { printPage, startPrint } from './tools/printPage.js'
function searchBox() {
  return `<div class="finder"><form class="search" role="search">${i('Search', 23)}<input id="query" type="search" autocomplete="off" placeholder="Busca llaveros, macetas, letreros..." aria-label="Buscar herramientas"><button type="button" class="photo" aria-label="Convertir foto a 3D" title="Convertir foto a 3D">${i('Camera', 21)}</button></form></div>`
}
function selectImage() {
  const d = modal(
    'De foto a 3D',
    `<p>Crea una litofanía con tu foto. El relieve revela la imagen cuando recibe luz por detrás.</p><label class="uploader choose">${i('ImagePlus', 32)}<b>Elige una foto o arrástrala aquí</b>JPG, PNG o WebP · hasta 24 MB<input type="file" accept="image/jpeg,image/png,image/webp"></label><p>Tu imagen se procesa en este dispositivo.</p><a href="#crear/litofania" class="textbutton">Ver un ejemplo ${i('ArrowRight', 15)}</a>`,
  )
  const load = async (f) => {
    try {
      openImg(await cleanImg(f))
      d.close()
    } catch (e) {
      toast(e.message)
      if (!$('#photoError')) {
        const el = document.createElement('p')
        el.id = 'photoError'
        d.append(el)
      }
      $('#photoError').textContent = e.message
    }
  }
  $('input', d).onchange = (e) => load(e.target.files[0])
  d.ondragover = (e) => e.preventDefault()
  d.ondrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    load(e.dataTransfer.files[0])
  }
  d.onclose = () => {
    d.ondrop = d.ondragover = d.onclose = null
  }
}
function filter(q, active = 'todo') {
  let words = norm(q.trim()).split(/\s+/)
  return apps.filter(
    (a) =>
      (active === 'todo' || a.groups.includes(active)) &&
      words.every((w) => norm([a.title, a.desc, a.search, a.id, ...a.groups].join(' ')).includes(w)),
  )
}
function activateSearch() {
  const input = $('#query')
  $('.photo').onclick = selectImage
  input.oninput = paint
  $('.search').onsubmit = (e) => {
    e.preventDefault()
    const list = filter(input.value, category)
    if (list.length === 1) jump(list[0].path)
  }
}
let category = 'todo'
function paint() {
  const matches = filter($('#query').value, category)
  $('#content').innerHTML =
    `<div class="title-row"><h2>${category === 'todo' ? 'Todas las herramientas' : cats.find((c) => c[0] === category)[1]} <small>${matches.length}</small></h2><select id="order" aria-label="Ordenar"><option value="pop">Populares</option><option value="az">De A a Z</option></select></div><div id="listing"></div>`
  const draw = () =>
    ($('#listing').innerHTML = matches.length
      ? cards(
          $('#order').value === 'az'
            ? [...matches].sort((a, b) => a.title.localeCompare(b.title, 'es'))
            : matches,
        )
      : `<div class="empty">${i('Search', 36)}<h2>No hay resultados</h2><p>Prueba otra palabra o cambia de categoría.</p><button class="btn" id="clear">Ver todo</button></div>`)
  $('#order').onchange = draw
  draw()
  if ($('#clear')) $('#clear').onclick = () => jump('#apps')
}
function catalog(cat, q) {
  category = cats.some((c) => c[0] === cat) ? cat : 'todo'
  root.innerHTML = `<section class="wrap page list"><a href="#inicio" class="back">${i('ArrowLeft', 16)} Inicio</a><h1>Explora las herramientas</h1>${searchBox()}<div class="chips">${chips(category)}</div><div id="content"></div></section>`
  $('#query').value = q || ''
  activateSearch()
  paint()
}
function favorites() {
  const rows = apps.filter((a) => favs().includes(a.id))
  root.innerHTML = `<section class="wrap page"><a href="#inicio" class="back">${i('ArrowLeft', 16)} Inicio</a><h1>Favoritos</h1><p class="sub">Herramientas que marcaste en este navegador.</p>${rows.length ? cards(rows) : `<div class="empty">${i('Heart', 42)}<h2>Guarda tus herramientas favoritas</h2><p>Pulsa el corazón en cualquier tarjeta para encontrarla aquí.</p><a href="#apps" class="btn">Ver herramientas</a></div>`}</section>`
}
let cleanup
const pagesBuild = import.meta.env.MODE === 'production'
const workshop = 'https://impretam-taller-mx.impretam0.chatgpt.site/'
const remote = new Set([
  'archivos', 'carrito', 'checkout', 'pedidos', 'pedido', 'taller',
  'apps', 'buscar', 'crear', 'imprime', 'proyectos', 'favoritos',
])
function render() {
  const [page, k, uid] = location.hash.slice(1).split('/')
  if (pagesBuild && remote.has(page)) {
    location.replace(workshop + location.hash)
    return
  }
  cleanup?.()
  cleanup = null
  $('#dialog').close()
  document.body.classList.toggle('innerPage', !!page && page !== 'inicio')
  nav()
  const target = appBy(k)
  if (page === 'imprime') {
    if (k === 'revisar') cleanup = edit(root, 'stl', undefined, true)
    else printPage(root)
  } else if (page === 'crear' && k === 'flexi') cleanup = flex(root, uid, logo)
  else if (page === 'crear' && target?.path.startsWith('#crear/'))
    cleanup = edit(root, k, uid)
  else if (['costos', 'ganancia', 'velocidad', 'filamento'].includes(page)) mountCosts(root, page)
  else if (page === 'aprende') mountLearn(root, k)
  else if (pages[page] && Object.hasOwn(pages, page))
    cleanup = shop(root, page, k, { pickProject, modelPicker, term: uid })
  else if (page === 'apps') catalog(k)
  else if (page === 'buscar') {
    let q = ''
    try {
      q = decodeURIComponent(k)
    } catch {}
    catalog('todo', q)
  } else if (page === 'proyectos') projects(root)
  else if (page === 'favoritos') favorites()
  else if (page === 'preguntas')
    root.innerHTML = `<div class="wrap page"><a href="#inicio" class="back">${i('ArrowLeft', 16)} Inicio</a>${faq()}</div>`
  else storefront(root)
  const label = $('h1', root)?.textContent || 'Taller de impresión 3D'
  document.title = page && page !== 'inicio' ? label + ' · IMPRETAM_OFFICIAL WEBSITE' : 'IMPRETAM_OFFICIAL WEBSITE'
  window.scrollTo(0, 0)
  help()
}
window.addEventListener('hashchange', render)
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'),
    link = e.target.closest('a')
  if (!e.target.closest('#links,#hamb') || link) closeNav()
  if (link?.hash && link.hash === location.hash) {
    e.preventDefault()
    render()
    return
  }
  if (b?.matches('.chips [data-cat]')) jump('#apps/' + b.dataset.cat)
  if (b?.dataset.fav) {
    const id = b.dataset.fav,
      sel = new Set(favs())
    if (sel.has(id)) sel.delete(id)
    else sel.add(id)
    store('fav', [...sel])
    b.classList.toggle('liked', sel.has(id))
    b.setAttribute('aria-pressed', sel.has(id))
    toast(sel.has(id) ? 'Guardado en Favoritos' : 'Se quitó de Favoritos')
    if (location.hash === '#favoritos') favorites()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeNav()
    if ($('.chat')) $('.chat').hidden = true
  }
  if (e.key === '/' && !e.target.closest('input,textarea,dialog,[contenteditable]') && !e.ctrlKey && !e.metaKey) {
    e.preventDefault()
    if ($('#query')) $('#query').focus()
    else findAnything()
  }
})
document.addEventListener('dragover', (e) => e.preventDefault())
document.addEventListener('drop', async (e) => {
  e.preventDefault()
  if (pagesBuild && e.dataTransfer.files[0]) {
    modal('Abre tu archivo en el taller', '<p>Selecciona tu archivo en el taller para preparar la impresión o editar tu proyecto.</p><a class="primary" href="#imprime">Imprime tu modelo</a> <a class="linebtn" href="#apps">Herramientas</a>')
    return
  }
  if (!e.target.closest('.workbench') && e.dataTransfer.files[0]) {
    try {
      if (/\.impretam$/i.test(e.dataTransfer.files[0].name)) return openProject(e.dataTransfer.files[0])
      if (/\.(stl|3mf|obj)$/i.test(e.dataTransfer.files[0].name))
        return startPrint(e.dataTransfer.files[0])
      openImg(await cleanImg(e.dataTransfer.files[0]))
    } catch (err) {
      toast(err.message)
    }
  }
})
if (!pagesBuild) initShop()
render()
