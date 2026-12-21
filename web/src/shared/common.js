import {
  createElement,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Boxes,
  Calculator,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Download,
  FolderOpen,
  Gift,
  GraduationCap,
  Heart,
  House,
  Image,
  KeyRound,
  Layers,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
  Flame,
  Lightbulb,
  Gamepad2,
  LayoutGrid,
  BookOpen,
  BriefcaseBusiness,
  Maximize,
  Minimize,
  Scan,
  ImagePlus,
  Scale,
  Hand,
  ZoomIn,
  ZoomOut,
  ChartNoAxesCombined,
  Gauge,
  Play,
  Pause,
  Grid3x3,
  Check,
  Move,
  Minus,
  Eye,
  Map,
  Settings2,
  TriangleAlert,
  FileBox,
  FileUp,
  BadgeCheck,
  MousePointer2,
  ShoppingCart,
  Store,
  Truck,
  Package,
  Printer,
  CloudUpload,
  ClipboardList,
  ShieldCheck,
  CreditCard,
  LoaderCircle,
  Pencil,
  Lock,
  ChevronsRight,
  Trash,
  FileDown,
  Archive,
  CircleCheck,
} from 'lucide'
const icons = {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Boxes,
  Calculator,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Download,
  FolderOpen,
  Gift,
  GraduationCap,
  Heart,
  House,
  Image,
  KeyRound,
  Layers,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
  Flame,
  Lightbulb,
  Gamepad2,
  LayoutGrid,
  BookOpen,
  BriefcaseBusiness,
  Maximize,
  Minimize,
  Scan,
  ImagePlus,
  Scale,
  Hand,
  ZoomIn,
  ZoomOut,
  ChartNoAxesCombined,
  Gauge,
  Play,
  Pause,
  Grid3x3,
  Check,
  Move,
  Minus,
  Eye,
  Map,
  Settings2,
  TriangleAlert,
  FileBox,
  FileUp,
  BadgeCheck,
  MousePointer2,
  ShoppingCart,
  Store,
  Truck,
  Package,
  Printer,
  CloudUpload,
  ClipboardList,
  ShieldCheck,
  CreditCard,
  LoaderCircle,
  Pencil,
  Lock,
  ChevronsRight,
  Trash,
  FileDown,
  Archive,
  CircleCheck,
}
export const i = (name, s = 19) => {
  let e = createElement(icons[name] || Box)
  e.setAttribute('width', s)
  e.setAttribute('height', s)
  e.setAttribute('aria-hidden', 'true')
  e.setAttribute('stroke-width', 1.9)
  return e.outerHTML
}
export const $ = (sel, root = document) => root.querySelector(sel)
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
export function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
}
export const norm = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
export function matchesSearch(value, terms) {
  const text = norm(value)
  return terms.every(t => t === 'pla' ? /\bpla\b/.test(text) : text.includes(t))
}
export function store(k, v) {
  try {
    localStorage.setItem('forma.' + k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
export function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem('forma.' + k)) ?? fallback
  } catch {
    return fallback
  }
}
let time
export function toast(msg) {
  const t = $('#toast')
  t.textContent = msg
  t.classList.add('on')
  clearTimeout(time)
  time = setTimeout(() => t.classList.remove('on'), 2900)
}
export function modal(title, body) {
  let d = $('#dialog')
  d.innerHTML =
    '<div class="modal-head"><h2>' +
    esc(title) +
    '</h2><button type="button" class="icon" aria-label="Cerrar" id="close">' +
    i('X') +
    '</button></div>' +
    body
  $('#close').onclick = () => d.close()
  d.onclick = (e) => {
    if (e.target === d) {
      let b = d.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        d.close()
    }
  }
  d.showModal()
  return d
}
export function download(blob, name) {
  let url = URL.createObjectURL(blob)
  let a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
export const favs = () => read('fav', [])
export const iconButton = (kind, desc, id, cls = 'icon') =>
  `<button class="${cls}" id="${id}" aria-label="${desc}" title="${desc}">${i(kind)}</button>`
export function fav(id) {
  return `<button class="icon fav ${favs().includes(id) ? 'liked' : ''}" data-fav="${id}" title="Favoritos" aria-label="Favoritos" aria-pressed="${favs().includes(id)}">${i('Heart', 18)}</button>`
}
export function jump(path) {
  if (location.hash === path) window.dispatchEvent(new Event('hashchange'))
  else location.hash = path
}
export const cleanImg = async (file) => {
  if (!file || !/^image\/(png|jpeg|webp|bmp|gif)$/i.test(file.type))
    throw Error('Elige una imagen JPG, PNG o WebP.')
  if (file.size > 24000000) throw Error('Usa una imagen de menos de 24 MB.')
  const img = await createImageBitmap(file).catch(() => {
    throw Error('No pudimos leer la foto. Prueba otra imagen.')
  })
  const canvas = document.createElement('canvas'),
    max = Math.max(img.width, img.height),
    scale = Math.min(1, 900 / max)
  canvas.width = Math.max(1, Math.round(img.width * scale))
  canvas.height = Math.max(1, Math.round(img.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  return canvas.toDataURL('image/jpeg', 0.9)
}
