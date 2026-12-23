import { apps, cats } from '../tools/catalog.js'
import { $, $$, esc, i } from '../shared/common.js'
import {
  createElement,
  Car,
  ClipboardList,
  UserRound,
  Cookie,
  Dog,
  Flower2,
  Lamp,
  PencilRuler,
  QrCode,
  ShoppingCart,
  Store,
  Type,
  Coffee,
} from 'lucide'
import './appMenu.css'

const toolIcons = {
  imagen: 'Image',
  vector: PencilRuler,
  anfora: Flower2,
  infinito: 'Boxes',
  'revisar-stl': 'Scan',
  orbita: 'RotateCcw',
  riel: 'Move',
  clicker: 'MousePointer2',
  teclado: 'Grid3x3',
  casita: 'House',
  hotel: 'KeyRound',
  estrella: 'Sparkles',
  medalla: 'BadgeCheck',
  flecha: 'ArrowRight',
  horario: 'Store',
  joyero: Flower2,
  arcoiris: 'House',
  cables: 'Layers',
  brocas: 'Boxes',
  placa: Car,
  florero: Flower2,
  costos: 'Calculator',
  mascota: Dog,
  maceta: 'House',
  nombre: 'KeyRound',
  letrero: Type,
  litofania: 'Image',
  qr: QrCode,
  bloques: 'Grid3x3',
  lampara: Lamp,
  separador: 'BookOpen',
  organizador: 'Boxes',
  cortador: Cookie,
  vaso: Coffee,
  lapicero: PencilRuler,
  ganancia: 'ChartNoAxesCombined',
  velocidad: 'Gauge',
  stl: 'FileBox',
  filamento: 'Scale',
  flexi: 'Move',
}

function icon(shape) {
  if (typeof shape === 'string') return i(shape, 18)
  return createElement(shape, {
    width: 18,
    height: 18,
    'aria-hidden': 'true',
    'stroke-width': 1.9,
  }).outerHTML
}

function categories() {
  const order = [
    'llaveros',
    'nombres',
    'fidgets',
    'clickers',
    'juego',
    'hogar',
    'foto',
    'organiza',
    'negocio',
    'edita',
    'calculo',
  ]
  const result = order.map((key) => {
    const [, title, symbol] = cats.find(([k]) => k === key)
    const tools = apps.filter((app) => app.groups.includes(key))
    return { key, title: key === 'edita' ? 'Editar tu STL' : title, symbol, tools }
  })
  result.push({
    key: 'venta',
    title: 'Impresión y pedidos',
    symbol: Store,
    tools: [
      { path: '#tienda', title: 'Tienda', icon: Store },
      { path: '#carrito', title: 'Carrito', icon: ShoppingCart },
      { path: '#cuenta', title: 'Mi cuenta', icon: UserRound },
      { path: '#pedidos', title: 'Mis pedidos', icon: ClipboardList },
    ],
  })
  return result
}

function toolLink(tool) {
  const shape = tool.icon || toolIcons[tool.id] || 'Box'
  return `<a href="${esc(tool.path)}">${icon(shape)}<span>${esc(tool.title)}</span></a>`
}

export function appMenu() {
  const groups = categories()
  const rows = groups
    .map(
      ({ key, title, symbol, tools }, index) => `
    <button type="button" class="im-category" style="grid-row:${index + 1}" id="im-category-${key}"
      aria-expanded="false" aria-controls="im-tools-${key}">
      ${icon(symbol)}<span>${esc(title)}</span><small aria-hidden="true">${tools.length}</small>${i('ChevronRight', 15)}
    </button>
    <div class="im-tools" id="im-tools-${key}" role="group" aria-labelledby="im-category-${key}" hidden>
      ${tools.map(toolLink).join('')}
    </div>`,
    )
    .join('')
  return `<div class="im-directory" style="--im-rows:${groups.length}">${rows}</div>
    <div class="im-directory-foot">
      <a href="#apps">${i('LayoutGrid', 17)}Ver todas las herramientas</a>
      <a href="#revisar-stl">${i('Scan', 17)}Revisar STL</a>
    </div>`
}

export function mountAppMenu() {
  const menu = $('#menuApps')
  const trigger = $('[data-menu="menuApps"]')
  const buttons = $$('.im-category', menu)
  const panels = $$('.im-tools', menu)
  const compact = () => matchMedia('(max-width: 650px)').matches
  let selected = -1
  let timer
  trigger.setAttribute('aria-controls', 'menuApps')

  function select(index) {
    clearTimeout(timer)
    if (selected === index) return
    if (selected >= 0) {
      buttons[selected].setAttribute('aria-expanded', 'false')
      panels[selected].hidden = true
    }
    selected = index
    if (selected < 0) return
    buttons[index].setAttribute('aria-expanded', 'true')
    panels[index].hidden = false
  }

  function openCategory(index) {
    if (compact()) {
      select(index === selected ? -1 : index)
      if (selected >= 0) {
        // Keep the expanded group in view inside the phone's scrollable navigation.
        const links = menu.closest('nav')
        const frame = links.getBoundingClientRect()
        const top = buttons[index].getBoundingClientRect().top - frame.top
        const below = panels[index].getBoundingClientRect().bottom - frame.bottom
        links.scrollTop += Math.min(top, Math.max(0, below))
      }
    } else select(index)
  }

  if (!compact()) select(0)
  trigger.addEventListener('click', () => {
    if (selected < 0 && !compact()) select(0)
  })
  trigger.addEventListener('keydown', (event) => {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    if (menu.hidden) trigger.click()
    buttons[event.key === 'ArrowUp' ? buttons.length - 1 : 0].focus()
  })
  buttons.forEach((button, index) => {
    button.onclick = () => openCategory(index)
    button.onpointerenter = (event) => {
      if (event.pointerType !== 'mouse' || compact()) return
      // A diagonal path from the selected category to a tool may cross the next row.
      clearTimeout(timer)
      timer = setTimeout(() => select(index), 90)
    }
    button.onpointerleave = () => clearTimeout(timer)
    button.onfocus = () => {
      if (!compact()) select(index)
    }
    button.onkeydown = (event) => {
      const next = {
        ArrowDown: (index + 1) % buttons.length,
        ArrowUp: (index + buttons.length - 1) % buttons.length,
        Home: 0,
        End: buttons.length - 1,
      }[event.key]
      if (Number.isInteger(next)) {
        event.preventDefault()
        buttons[next].focus()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        select(index)
        $('a', panels[index]).focus()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        if (compact() && selected === index) select(-1)
        else trigger.focus()
      }
    }
    panels[index].onkeydown = (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        buttons[index].focus()
      }
    }
  })
  menu.onkeydown = (event) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    trigger.click()
    trigger.focus()
  }
  menu.parentElement.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !menu.parentElement.contains(event.relatedTarget) && !menu.hidden)
      trigger.click()
  })
}
