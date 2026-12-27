import { pages, quoteOnly } from './shop/pages.js'
import { loadSite, applySite, homeCategories } from './site.js'
import { track, activityHooks } from './activity.js'
const loadWorkshop = () => import('./workshop.js')
import './app/style.css'
// This stylesheet also contains the responsive layout of the shared grid and header.
import './editor/editor.css'
import { nav, closeNav, logo } from './app/navigation.js'
import { initShop } from './shop/session.js'
import {
  $,
  i,
  store,
  norm,
  toast,
  favs,
  jump,
  cleanImg,
} from './shared/common.js'
import { apps, cats, chips, appBy, cards } from './tools/catalog.js'
import { mountCosts } from './tools/costs.js'
import { mountLearn } from './tools/learn.js'
import { help, faq } from './app/help.js'
const homeTitle = document.title
const root = $('#app')
import './tools/directory.css'
import './tools/preview-dialog.js'
import reviewImage from './assets/tools/revisar-stl.webp'
import { findAnything } from './catalog/storefront.js'
import { loadParts } from './catalog/products.js'
import { keyDemo, mountKeyDemo } from './tools/key-demo.js'
import { shopShortcut } from './catalog/store-catalog.js'
import { loadCatalogPrices } from './catalog/catalog-pricing.js'
function searchBox() {
  return `<div class="finder"><form class="search" role="search">${i('Search', 23)}
    <input id="query" type="search" autocomplete="off" placeholder="Busca una herramienta, por ejemplo, visor 3D" aria-label="Buscar herramientas">
  </form></div>`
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
  const home = !location.hash || location.hash === '#inicio'
  category = cats.some((c) => c[0] === cat) ? cat : 'todo'
  root.innerHTML = `<section class="wrap page list directory">
    <div class="directoryHead">
      <div>
        <h1>Herramientas <em>3D</em></h1>
        <p>Personaliza y descarga gratis en STL o 3MF. También imprimimos en México.</p>
        ${searchBox()}
      </div>
      <a class="reviewShortcut" href="#revisar-stl">
        <div><strong>¿Ya tienes un STL?</strong><p>Comprueba la malla y el tamaño antes de imprimir.</p>
        <span>Revisar STL ${i('ArrowRight',16)}</span></div>
        <img src="${reviewImage}" alt="" width="450" height="300">
      </a>
    </div>
    ${home ? shopShortcut(homeCategories()) : ''}
    <div class="chips" role="group" aria-label="Categorías de herramientas">${chips(category)}</div>
    <div id="content"></div>
    ${home ? keyDemo() : ''}
  </section>`
  const chipsBar = $('.directory .chips')
  const selected = $('[aria-pressed=true]', chipsBar)
  if (selected && chipsBar.scrollWidth > chipsBar.clientWidth)
    chipsBar.scrollLeft = selected.offsetLeft - chipsBar.offsetLeft - 8
  $('#query').value = q || ''
  activateSearch()
  paint()
}
function favorites() {
  const rows = apps.filter((a) => favs().includes(a.id))
  root.innerHTML = `<section class="wrap page"><a href="#inicio" class="back">${i('ArrowLeft', 16)} Inicio</a><h1>Favoritos</h1><p class="sub">Herramientas que marcaste en este navegador.</p>${rows.length ? cards(rows) : `<div class="empty">${i('Heart', 42)}<h2>Guarda tus herramientas favoritas</h2><p>Pulsa el corazón en cualquier tarjeta para encontrarla aquí.</p><a href="#apps" class="btn">Ver herramientas</a></div>`}</section>`
}
let cleanup
let routeVersion = 0
async function render() {
  const version = ++routeVersion
  const [page, k, uid] = location.hash.slice(1).split('/')
  cleanup?.()
  cleanup = null
  $('#dialog').close()
  document.body.classList.toggle('innerPage', !!page && page !== 'inicio')
  if(!page || ['inicio','tienda','mayoreo','preguntas'].includes(page)){
    await loadSite()
    if ((!page || page === 'inicio') && !quoteOnly) await loadCatalogPrices()
    if(version!==routeVersion)return
  }
  nav()
  let tools
  const reviewing = page === 'revisar-stl'
  if (reviewing || ['crear', 'proyectos', 'imprime'].includes(page) || Object.hasOwn(pages, page)) {
    const switchingCategory = page === 'tienda' && !!root.querySelector('#soBody .scBar')
    if (!switchingCategory)
      root.innerHTML = '<div class="wrap page" role="status">Abriendo el taller…</div>'
    try {
      if (page === 'crear' && k === 'kitcard') tools = await import('./kit/kit.js')
      else if (['tienda', 'carrito', 'checkout', 'mayoreo'].includes(page)) {
        // Keep the previous grid until the next category is ready. mountCatalog handles retries.
        const needsParts = switchingCategory && (!k || k === 'todo' || k === 'repuestos')
        ;[tools] = await Promise.all([
          page === 'tienda' ? import('./shop/shop-shell.js') : loadWorkshop(),
          loadCatalogPrices({ reuse: switchingCategory }),
          needsParts && loadParts().catch(() => null),
        ])
      } else tools = reviewing ? await import('./tools/stl-check.js') : await loadWorkshop()
    } catch {
      if (version === routeVersion) {
        root.innerHTML = '<section class="wrap page"><h1>No se pudo abrir el taller</h1><p>Comprueba tu conexión y vuelve a cargar los archivos.</p><button class="btn">Reintentar</button> <a href="#inicio">Volver al inicio</a></section>'
        $('button', root).onclick = () => location.reload()
      }
      return
    }
    if (version !== routeVersion) return
  }
  const { edit, projects, printPage, flex, shop, pickProject, modelPicker } = tools || {}
  const target = appBy(k)
  if (reviewing) cleanup = tools.mountStlCheck(root)
  else if (page === 'imprime') {
    if (k === 'revisar') cleanup = edit(root, 'stl', undefined, true)
    else cleanup = printPage(root)
  } else if (page === 'crear' && k === 'kitcard') cleanup = tools.kitCard(root)
  else if (page === 'crear' && k === 'flexi') cleanup = flex(root, uid, logo)
  else if (page === 'crear' && target?.path.startsWith('#crear/'))
    cleanup = edit(root, k, uid)
  else if (['costos', 'ganancia', 'velocidad', 'filamento'].includes(page)) mountCosts(root, page)
  else if (page === 'aprende') mountLearn(root, k)
  else if (page === 'tienda') tools.mountStore(root, k, uid)
  else if (pages[page] && Object.hasOwn(pages, page))
    cleanup = shop(root, page, k, { pickProject, modelPicker })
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
  else catalog('todo')
  applySite(page,root)
  const demo = $('.nameDemo', root)
  if (demo && !demo.closest('[hidden]')) cleanup = mountKeyDemo(demo, loadWorkshop)
  if(page==='crear'&&target)track('tool',target.title)
  if(['costos','ganancia','velocidad','filamento','revisar-stl'].includes(page))track('tool',page)
  const label = $('h1', root)?.textContent || 'Taller de impresión 3D'
  document.title = quoteOnly && (!page || page === 'inicio') ? homeTitle : label + ' · IMPRETAM'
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
  if (b?.matches('.chips [data-cat]')) {
    const chosen = b.dataset.cat
    if (category === chosen) return
    jump('#apps/' + chosen)
  }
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
  if (!e.target.closest('.workbench') && e.dataTransfer.files[0]) {
    try {
      const files = Array.from(e.dataTransfer.files)
      const file = files[0]
      const { openProject, startPrint, openImg } = await loadWorkshop()
      if (/\.impretam$/i.test(file.name)) return openProject(file)
      if (files.length>1 && /\.(stl|3mf|obj|zip)$/i.test(file.name))
        return (await import('./tools/model-link-form.js')).openModelSources(startPrint,files)
      if (/\.(stl|3mf|obj|zip)$/i.test(file.name))
        return startPrint(file)
      openImg(await cleanImg(file))
    } catch (err) {
      toast(err.message)
    }
  }
})
initShop()
activityHooks()
if(location.hash && !['#inicio','#tienda','#mayoreo','#preguntas'].includes(location.hash.split('/')[0])) loadSite().then(render)
else render()
