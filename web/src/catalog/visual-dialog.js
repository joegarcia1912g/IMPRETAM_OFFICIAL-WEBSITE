import { esc, i, modal } from '../shared/common.js'
import { loadParts, partPhoto } from './products.js'
import { appBy, toolPhoto } from '../tools/catalog.js'
import { readPhoto, modelSearchLinks } from './visual-photo.js'
import { signature, distance } from './visual-signature.js'
import './visual-dialog.css'

const local = import.meta.glob('../assets/store/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const external = 'target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"'

async function closestParts(sig) {
  const [items, { default: index }] = await Promise.all([
    loadParts(),
    import('./part-signatures.js'),
  ])
  return items.map((part) => {
    const variants = part.options.length ? part.options : [part]
    const best = variants
      .map((ref) => ({ ref, score: distance(sig, index[ref.sku]) }))
      .sort((a, b) => a.score - b.score)[0]
    const file = partPhoto(part, best.ref)
    return {
      score: best.score,
      title: part.name,
      detail: [
        part.options.length ? part.options.length + ' opciones' : best.ref.sku,
        part.models.join(' / '),
      ]
        .filter(Boolean)
        .join(' · '),
      url: '#tienda/repuestos/' + encodeURIComponent(best.ref.sku),
      img: local['../assets/store/' + file] || file,
    }
  })
}

async function closestModels(sig) {
  const { default: library } = await import('./model-signatures.js')
  return library.map((item) => {
    const app = item.id && appBy(item.id)
    const score = distance(sig, item.signature)
    return app
      ? {
          title: app.title,
          detail: 'Personalizar en IMPRETAM',
          img: toolPhoto(item.id),
          url: app.path,
          term: item.term,
          score,
        }
      : { ...item, detail: 'Instructables · ' + item.author, score }
  })
}

function card(row) {
  const away = row.url.startsWith('https://')
  return `<a class="vsItem" href="${esc(row.url)}" ${away ? external : ''}>
    <img src="${esc(row.img)}" loading="lazy" decoding="async" alt="" referrerpolicy="no-referrer">
    <span><strong>${esc(row.title)}</strong><small>${esc(row.detail)}</small></span>
    ${i(away ? 'ArrowUpRight' : 'ChevronRight', 16)}
  </a>`
}

export function openVisualSearch(mode) {
  const models = mode === 'models'
  const dialog = modal(
    models ? 'Buscar modelos 3D por foto' : 'Buscar repuestos por foto',
    `<section class="vsBody">
    <label class="vsDrop">
      <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Elegir foto">
      <span class="vsThumb">${i('ImagePlus', 28)}</span>
      <span><strong>Elige o arrastra una foto</strong><small>JPG, PNG o WebP · hasta 12 MB</small></span>
    </label>
    <p class="vsPrivacy">La comparación se hace en tu dispositivo. Usa una foto de un solo objeto sobre un fondo sencillo.</p>
    <p class="vsStatus" role="status"></p>
    <div class="vsItems"></div>
    ${
      models
        ? `<div class="vsMore">
      <label>Buscar más modelos por nombre<input type="search" maxlength="90" placeholder="Ej. soporte para celular"></label>
      <div class="vsSites">
        <a class="linebtn" ${external}>MakerWorld ${i('ArrowUpRight', 16)}</a>
        <a class="linebtn" ${external}>Printables ${i('ArrowUpRight', 16)}</a>
      </div>
      <p>También puedes <a href="https://3dsearch.net/image_search.php" ${external}>subir tu foto en 3DSEARCH ${i('ArrowUpRight', 14)}</a>. Abre otro sitio. Tu foto no se transfiere automáticamente.</p>
      <p>Antes de imprimir, revisa la licencia del modelo y descarga el STL o 3MF en la página del autor.</p>
    </div>`
        : ''
    }
  </section>`,
  )
  const root = dialog.querySelector('.vsBody')
  const get = (sel) => root.querySelector(sel)
  const status = get('.vsStatus'),
    results = get('.vsItems')
  const zone = get('.vsDrop'),
    upload = get('input[type=file]'),
    query = get('input[type=search]')
  let sig = '',
    revision = 0,
    ticket = 0,
    busy = false,
    failure = ''
  const current = (id) => id === revision && dialog.open && root.isConnected
  function links() {
    if (!models) return
    const urls = modelSearchLinks(query.value)
    const [maker, printables] = root.querySelectorAll('.vsSites a')
    maker.href = query.value.trim() ? urls.maker : 'https://makerworld.com/'
    printables.href = query.value.trim() ? urls.printables : 'https://www.printables.com/'
  }
  if (query) query.oninput = links
  async function draw() {
    const id = ++revision
    results.replaceChildren()
    status.textContent = failure || (busy ? 'Leyendo la foto…' : '')
    if (!sig || busy || failure) return
    status.textContent = 'Comparando formas y colores…'
    try {
      const rows = await (models ? closestModels(sig) : closestParts(sig))
      if (!current(id)) return
      const matches = rows
        .filter((r) => Number.isFinite(r.score))
        .sort((a, b) => a.score - b.score)
        .slice(0, 6)
      if (!matches.length) throw Error()
      let visible = matches
      if (models && matches[0].score <= 0.055) {
        // With a very close match, prefer related designs over similar backgrounds.
        const first = matches[0]
        const keywords = first.term.split(' ').filter((word) => word.length >= 3)
        visible = [
          first,
          ...rows
            .filter((r) => r !== first && r.term.split(' ').some((term) => keywords.includes(term)))
            .sort((a, b) => a.score - b.score)
            .slice(0, 3),
        ]
      }
      results.innerHTML = visible.map(card).join('')
      status.textContent = models
        ? 'Resultados de la colección local. Los proyectos externos se abren en la página del autor.'
        : 'Repuestos con aspecto similar. Confirma el código y el modelo antes de pedir.'
      if (matches[0].score > 0.165) {
        status.textContent =
          'La similitud es baja. Prueba otra foto de frente, con buena luz y sin objetos alrededor.'
      }
      if (models && !query.value && matches[0].score <= 0.165) {
        query.value = matches[0].term || matches[0].title
        links()
      }
    } catch {
      if (current(id))
        status.textContent =
          'No se pudo consultar el índice. Intenta con otra foto o vuelve a abrir el buscador.'
    }
  }
  async function search(file) {
    if (!file) return
    const id = ++ticket
    failure = sig = ''
    if (query) query.value = ''
    links()
    busy = true
    get('.vsThumb').innerHTML = i('ImagePlus', 28)
    get('.vsDrop strong').textContent = 'Elige o arrastra una foto'
    draw()
    try {
      const canvas = await readPhoto(file)
      if (id !== ticket || !root.isConnected || !dialog.open) return
      const raw = canvas.getContext('2d').getImageData(0, 0, 96, 96).data
      sig = signature(raw, 96, 96)
      if (!sig)
        throw Error('No se distingue el objeto. Prueba con más contraste y un fondo sencillo.')
      get('.vsThumb').replaceChildren(canvas)
      get('.vsDrop strong').textContent = 'Cambiar foto'
    } catch (error) {
      if (id !== ticket) return
      failure =
        error instanceof DOMException
          ? 'No se pudo leer la imagen. Prueba con otro archivo.'
          : error.message
    }
    if (id === ticket && root.isConnected && dialog.open) {
      busy = false
      draw()
    }
  }
  results.onclick = (e) => {
    if (e.target.closest('a[href^="#"]')) dialog.close()
  }
  upload.onchange = () => {
    search(upload.files[0])
    upload.value = ''
  }
  zone.ondragover = (e) => {
    e.preventDefault()
    zone.classList.add('over')
  }
  zone.ondragleave = () => zone.classList.remove('over')
  zone.ondrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    zone.classList.remove('over')
    search(e.dataTransfer.files[0])
  }
  root.onpaste = (e) => {
    const file = e.clipboardData.files[0]
    if (file?.type.startsWith('image/')) {
      e.preventDefault()
      search(file)
    }
  }
  dialog.addEventListener(
    'close',
    () => {
      ticket++
      revision++
      root.remove()
      sig = ''
    },
    { once: true },
  )
  links()
  draw()
  upload.focus()
}
