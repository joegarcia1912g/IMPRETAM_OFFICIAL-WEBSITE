import { $, $$, i, read, store, modal, iconButton } from '../shared/common.js'
import { appMenu, mountAppMenu } from './app-menu.js'
import { findAnything, siteFooter } from '../catalog/storefront.js'
import './navigation.css'
import { updateCart } from '../shop/session.js'
import { newsletter, bindNewsletter } from '../shop/newsletter.js'

import logoImpretam from '../assets/impretam.png'
const mark = `<svg class="logotipo" viewBox="397 434 866 733" width="62" height="53" aria-hidden="true"><image width="1600" height="1600" href="${logoImpretam}"/></svg>`
const logo = `<a href="#inicio" class="brand" aria-label="IMPRETAM Inicio">${mark}<span>IMPRETAM</span></a>`
const shortcut = (href, ic, t) => `<a href="#${href}">${i(ic, 17)}${t}</a>`
function nav() {
  const mode = read('dark', false)
  document.documentElement.classList.toggle('dark', mode)
  const toggler = (title, key, body) =>
    `<div class="navgroup"><button data-menu="${key}" aria-expanded="false">${title} ${i('ChevronDown', 15)}</button><div class="pop" id="${key}" hidden>${body}</div></div>`
  const options = `${toggler('Herramientas', 'menuApps', appMenu())}
 <a class="toShop" href="#tienda">Tienda</a>
 <a class="toPrint" href="#imprime">Imprime tu modelo</a>
 ${toggler('Calculadoras', 'menuCalc', shortcut('costos', 'Calculator', 'Costo de impresión') + shortcut('ganancia', 'ChartNoAxesCombined', 'Ganancia por venta') + shortcut('velocidad', 'Gauge', 'Velocidad de impresión') + shortcut('filamento', 'Scale', 'Metros de filamento'))}
 ${toggler('Aprende', 'menuLearn', shortcut('aprende', 'GraduationCap', 'Academia 3D') + shortcut('aprende/modelo', 'BookOpen', 'Primeros pasos') + shortcut('preguntas', 'CircleHelp', 'Preguntas frecuentes'))}
 ${toggler('Mi espacio', 'menuPersonal', shortcut('cuenta', 'KeyRound', 'Mi cuenta') + shortcut('proyectos', 'FolderOpen', 'Mis diseños') + shortcut('archivos', 'FileBox', 'Mis archivos STL') + shortcut('pedidos', 'ClipboardList', 'Mis pedidos') + shortcut('favoritos', 'Heart', 'Favoritos'))}`
  $('#bar').innerHTML = `<div class="wrap nav">${logo}<nav id="links" aria-label="Principal">${options}</nav>
 <div class="rightnav"><a href="#tienda" class="itMobileShop">Tienda</a><a href="#imprime" class="itMobilePrint">Imprime tu modelo</a>
 <button class="icon" id="itFind" aria-label="Buscar en IMPRETAM" title="Buscar productos y herramientas">${i('Search',21)}</button>
 <a href="#carrito" class="cartLink" aria-label="Carrito">${i('ShoppingCart', 20)}<b hidden></b></a>${iconButton(mode ? 'Sun' : 'Moon', mode ? 'Tema claro' : 'Tema oscuro', 'dark')}<button id="hamb" class="icon" aria-label="Menú" aria-expanded="false" aria-controls="links">${i('Menu', 23)}</button></div></div>`
  $('#itFind').onclick = findAnything
  const showBulletin = ['', '#inicio', '#mayoreo', '#mayoreo/reventa'].includes(location.hash) || location.hash.startsWith('#tienda')
  $('#foot').innerHTML = (showBulletin ? newsletter() : '') + siteFooter(logo)
  if (showBulletin) bindNewsletter()
  $('#notices').onclick = () => {
    const dialog = modal(
      'Acerca de IMPRETAM',
      `<p>IMPRETAM es un taller independiente para diseñar y cotizar impresiones. Los diseños, favoritos y preferencias se guardan en tu navegador. Al borrar los datos del sitio se perderán los ajustes locales. Mis archivos y Mis pedidos se guardan en tu cuenta al usar la tienda.</p><p>Las imágenes de las herramientas son ejemplos generados con IA. El visor muestra el modelo que vas a descargar. Las llaves, argollas, interruptores y otros accesorios se consiguen por separado.</p><details><summary>Licencias de código y tipografías</summary><div class="credits" aria-busy="true">Cargando créditos…</div></details>`,
    )
    const details = $('details', dialog)
    const credits = $('.credits', details)
    details.ontoggle = async () => {
      if (!details.open) return
      try {
        const { showNotices } = await import('./notices.js')
        if (!details.isConnected) return
        details.ontoggle = null
        showNotices(credits)
      } catch {
        credits.textContent = 'No se pudieron cargar las licencias. Recarga la página e inténtalo de nuevo.'
      } finally {
        credits.setAttribute('aria-busy', 'false')
      }
    }
  }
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
    menuApps: ['', 'inicio', 'apps', 'crear', 'revisar-stl', 'buscar'],
    menuPersonal: ['cuenta','proyectos','archivos','pedidos','favoritos'],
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
const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href =
  'data:image/svg+xml,' +
  encodeURIComponent(mark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
document.head.append(favicon)

export { nav, closeNav, logo }
