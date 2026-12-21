import './style.css'
import { appMenu, mountAppMenu } from './appMenu'
import { pickProject, openProject } from './projectFile'
import { updateCart, shop, pages } from './shop'
import {
  $,
  $$,
  i,
  read,
  store,
  norm,
  esc,
  toast,
  favs,
  jump,
  modal,
  cleanImg,
  iconButton,
} from './common'
import { apps, cats, chips, appBy, picture, cards } from './catalog'
import { edit, projects, openImg } from './editor'
import { flex, openInFlexi } from './flex/flex'
import { queueModel } from './modelImport'
import { mountCosts } from './costs'
import { mountLearn } from './learn'
import { credits } from './notices'
import { help, faq } from './help'
const root = $('#app')
import logoImpretam from './assets/impretam.png?inline'
const mark = `<svg class="logotipo" viewBox="397 434 866 733" width="62" height="53" aria-hidden="true"><image width="1600" height="1600" href="${logoImpretam}"/></svg>`
const logo = `<a href="#inicio" class="brand" aria-label="IMPRETAM Inicio">${mark}<span>IMPRETAM</span></a>`
import { storefront, findAnything, siteFooter } from './storefront'
import { printPage, startPrint } from './printPage'
const shortcut = (href, ic, t) => `<a href="#${href}">${i(ic, 17)}${t}</a>`
function nav() {
  const mode = read('dark', false)
  document.documentElement.classList.toggle('dark', mode)
  const toggler = (title, key, body) =>
    `<div class="navgroup"><button data-menu="${key}" aria-expanded="false">${title} ${i('ChevronDown', 15)}</button><div class="pop" id="${key}" hidden>${body}</div></div>`
  const options = `<a class="toShop" href="#tienda">Catálogo</a>
 <a class="toPrint" href="#imprime">Imprime tu modelo</a>
 ${toggler('Herramientas', 'menuApps', appMenu())}
 ${toggler('Calculadoras', 'menuCalc', shortcut('costos', 'Calculator', 'Costo de impresión') + shortcut('ganancia', 'ChartNoAxesCombined', 'Ganancia por venta') + shortcut('velocidad', 'Gauge', 'Velocidad de impresión') + shortcut('filamento', 'Scale', 'Metros de filamento'))}
 ${toggler('Aprende', 'menuLearn', shortcut('aprende', 'GraduationCap', 'Academia 3D') + shortcut('aprende/modelo', 'BookOpen', 'Primeros pasos') + shortcut('preguntas', 'CircleHelp', 'Preguntas frecuentes'))}
 ${toggler('Mi espacio', 'menuPersonal', shortcut('proyectos', 'FolderOpen', 'Mis diseños') + shortcut('archivos', 'FileBox', 'Mis archivos STL') + shortcut('pedidos', 'ClipboardList', 'Mis pedidos') + shortcut('favoritos', 'Heart', 'Favoritos'))}`
  $('#bar').innerHTML = `<div class="wrap nav">${logo}<nav id="links" aria-label="Principal">${options}</nav>
 <div class="rightnav"><a href="#tienda" class="itMobileShop">Catálogo</a><a href="#imprime" class="itMobilePrint">Imprime tu modelo</a>
 <button class="icon" id="itFind" aria-label="Buscar en IMPRETAM" title="Buscar productos y herramientas">${i('Search',21)}</button>
 <a href="#carrito" class="cartLink" aria-label="Carrito">${i('ShoppingCart', 20)}<b hidden></b></a>${iconButton(mode ? 'Sun' : 'Moon', mode ? 'Tema claro' : 'Tema oscuro', 'dark')}<button id="hamb" class="icon" aria-label="Menú" aria-expanded="false" aria-controls="links">${i('Menu', 23)}</button></div></div>`
  $('#itFind').onclick = findAnything
  $('#foot').innerHTML = siteFooter(logo)
  $('#notices').onclick = () =>
    modal(
      'Acerca de IMPRETAM',
      `<p>IMPRETAM es un taller independiente para diseñar y cotizar impresiones. Los diseños, favoritos y preferencias se guardan en tu navegador. Al borrar los datos del sitio se perderán los ajustes locales. Mis archivos y Mis pedidos se guardan en tu cuenta al usar la tienda.</p><p>La imagen de portada generada con IA y las imágenes de las herramientas ilustran las posibilidades de diseño. Consulta el modelo interactivo para ver la pieza que exportarás.</p><details><summary>Licencias de código y tipografías</summary><pre>${esc(credits)}</pre></details>`,
    )
  $('#dark').onclick = () => {
    store('dark', !document.documentElement.classList.contains('dark'))
    nav()
  }
  $('#hamb').onclick = () =>
    $('#hamb').setAttribute('aria-expanded', $('#links').classList.toggle('open'))
  $$('[data-menu]').forEach(
    (b) =>
      (b.onclick = () => {
        const panel = $('#' + b.dataset.menu),
          opened = !panel.hidden
        closeNav(false)
        b.setAttribute('aria-expanded', !opened)
        panel.hidden = opened
      }),
  )
  let link = Object.entries({
    menuApps: ['apps', 'crear'],
    menuPersonal: ['proyectos','archivos','pedidos','favoritos'],
    menuCalc: ['costos', 'velocidad', 'ganancia', 'filamento'],
    menuLearn: ['aprende', 'preguntas'],
  }).find(([, r]) => r.includes(location.hash.slice(1).split('/')[0]))
  if (link) $('[data-menu="' + link[0] + '"]').classList.add('active')
  $$('#links>a')
    .find((a) => a.hash === location.hash.split('/')[0])
    ?.classList.add('active')
  const currentPath = location.hash.split('/')[0]
  for (const a of $$('#bar a')) {
    if (a.hash === currentPath) a.setAttribute('aria-current', 'page')
  }
  mountAppMenu()
  updateCart()
}
function closeNav(mobile = true) {
  $$('.pop').forEach((p) => (p.hidden = true))
  $$('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', false))
  if (mobile) {
    $('#links').classList.remove('open')
    $('#hamb').setAttribute('aria-expanded', 'false')
  }
}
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
function modelPicker(file) {
  const d = modal(
    'Abrir un modelo 3D',
    `<div id="modelPicker"><p>Elige cómo quieres modificarlo.</p><div class="pickSource"><button class="linebtn pressed" data-open="stl" aria-pressed="true">${i('Scale', 17)} Escalar y girar</button><button class="linebtn" data-open="flexi" aria-pressed="false">${i('Move', 17)} Crear un flexi</button></div>
 <label class="uploader">${i('FileUp', 25)}<span>Elige o arrastra un STL, 3MF u OBJ</span><input type="file" aria-label="Abrir modelo 3D"></label><p id="fileInfo"></p>
 <div class="end"><button class="textbutton" id="pickFile">${i('FolderOpen', 16)} Abrir proyecto</button><button class="btn" id="goModel" disabled></button></div></div>`,
  )
  $('#pickFile', d).onclick = () => {
    d.close()
    pickProject()
  }
  let target = 'stl'
  const next = $('#goModel', d),
    info = $('#fileInfo', d)
  function update() {
    if (file && /\.impretam$/i.test(file.name)) {
      d.close()
      return openProject(file)
    }
    const limit = target === 'stl' && file && /\.stl$/i.test(file.name) ? 32 : 24
    const error = file && (!/\.(stl|obj|3mf)$/i.test(file.name) || file.size > limit * 1000000)
    info.textContent = error
      ? 'Revisa la extensión y el tamaño del archivo. El límite es de ' + limit + ' MB.'
      : file
        ? file.name + ' · ' + (file.size / 1e6).toFixed(2) + ' MB'
        : 'Los archivos se procesan en tu dispositivo. Hasta 24 MB, o 32 MB para STL en el visor.'
    next.disabled = !file || error
    next.innerHTML =
      (target === 'flexi' ? 'Abrir en Flexis ' : 'Abrir en el visor ') + i('ArrowRight', 16)
  }
  for (const b of $$('[data-open]', d))
    b.onclick = () => {
      target = b.dataset.open
      for (const opt of $$('[data-open]', d)) {
        opt.classList.toggle('pressed', b === opt)
        opt.setAttribute('aria-pressed', b === opt)
      }
      update()
    }
  $('input', d).onchange = (e) => {
    file = e.target.files[0]
    update()
  }
  d.ondrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    file = e.dataTransfer.files[0]
    update()
  }
  d.onclose = () => {
    d.ondrop = d.onclose = null
  }
  next.onclick = () => {
    if (!file || next.disabled) return
    d.close()
    if (target === 'flexi') openInFlexi(file)
    else {
      queueModel(file)
      jump('#crear/stl')
    }
  }
  update()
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
const workshop = 'https://impretam-taller-mx.impretam0.chatgpt.site/'
function render() {
  const route = location.hash.slice(1).split('/')[0]
  const remote = ['archivos','carrito','checkout','pedidos','pedido','taller']
  if (import.meta.env.PROD) remote.push('apps','buscar','crear','imprime','proyectos','favoritos')
  if (remote.includes(route)) {
    location.replace(workshop + location.hash)
    return
  }
  cleanup?.()
  cleanup = null
  $('#dialog').close()
  const [page, k, uid] = location.hash.slice(1).split('/')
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
  if (import.meta.env.PROD && e.dataTransfer.files[0]) {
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
const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href =
  'data:image/svg+xml,' +
  encodeURIComponent(mark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
document.head.append(favicon)
render()
