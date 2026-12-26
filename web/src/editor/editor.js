import { nfcTools } from '../shared/nfc-tools.js'
import { orderPrint } from '../shop/print-order.js'
import { DoubleSide, Group, Mesh, MeshStandardMaterial } from 'three'
import { readGeometry, takeQueuedModel } from './model-import.js'
import { modelWithColors, hasFileColors } from './archivo-color.js'
import { openSlicerFile } from '../export/slicer.js'
import { openModelSources } from '../tools/model-link-form.js'
import { reviewModel, takeBuildItem, sourceProject, hasProjectChoices } from '../tools/model-transfer.js'
import { registerEditors, takeProject, pickProject, openProject, projectOptions, packProject } from './project-file.js'
import { createProjectAutosave, mountDrafts } from './project-autosave.js'
import { fontPicker } from './font-picker.js'
import { tagPanel, pocketMessage } from './nfc.js'
import { nfcDefaults } from '../geometry/pocket.js'
import { $, $$, esc, i, toast, iconButton, fav, store, read, modal, jump, cleanImg, download } from '../shared/common.js'
import { textModels } from '../geometry/text-models.js'
import { shapes } from '../geometry/shapes.js'
import { home } from '../geometry/home.js'
import { toys } from '../geometry/toys.js'
import { blocks } from '../geometry/blocks.js'
import { viewer, dispose } from './viewer.js'
import { exportOptions } from '../export/export-options.js'
import { appBy, picture } from '../tools/catalog.js'
import './precision.css'
import { clickerGuide, artworkGuide, updateArtwork, cubeGuide, updateCube } from './model-guides.js'
import { mountParameter } from './parameter-control.js'
import { mountSizeTarget } from './size-target.js'
import { clayColors, surfacePicker, updateVase } from './vase-controls.js'
import { designHistory, dimensionsLabel } from './design-history.js'
import { keySteps } from './key-steps.js'
import { createEngine } from '../engines/studio.js'
import { imageTools } from '../engines/image-to-mesh/index.js'
import { parametric } from '../engines/parametric/index.js'
import { readArtwork } from '../engines/svg-to-3d/input.js'
import { studioSettings } from './studio-settings.js'
export const models = { ...imageTools, ...parametric, ...textModels, ...shapes, ...home, ...toys, bloques: blocks }
const angle = (k) => ({
  type: 'range',
  key: k,
  label: 'Rotar en ' + k,
  value: 0,
  min: -180,
  max: 180,
  step: 5,
  unit: '°',
})
const scaleModel = {
  fields: [
    { key: 'archivo', type: 'file', label: 'Archivo 3D', value: '' },
    {
      type: 'range',
      key: 'escala',
      label: 'Escala uniforme',
      value: 100,
      min: 5,
      max: 400,
      step: 0.01,
      unit: '%',
    },
    angle('X'),
    angle('Y'),
    angle('Z'),
    { type: 'color', key: 'color', label: 'Color', value: '#8766e9' },
  ],
  build(p) {
    if (!p.archivo) throw Error('Elige un archivo STL, 3MF u OBJ para comenzar.')
    if (p.archivo.userData.previewFaces) {
      const material = new MeshStandardMaterial({ color: p.color, flatShading: true, side: DoubleSide })
      return new Group().add(new Mesh(p.archivo, material))
    }
    const geo = p.archivo.clone()
    geo.center()
    geo.rotateX((p.X * Math.PI) / 180)
    geo.rotateY((p.Y * Math.PI) / 180)
    geo.rotateZ((p.Z * Math.PI) / 180)
    const f = p.escala / 100
    geo.scale(f, f, f)
    geo.computeBoundingBox()
    geo.translate(0, 0, -geo.boundingBox.min.z)
    geo.computeVertexNormals()
    return modelWithColors(geo, p.color)
  },
}
registerEditors({ ...models, stl: scaleModel })
const switchTip = 'Elige un interruptor de montaje en placa con vástago en cruz. La vista armada simula el mecanismo. La cotización y los archivos incluyen solo las piezas impresas.'
const tips = {
  imagen: 'Usa un logo de colores planos. Si tiene fondo blanco, prueba «Quitar fondo uniforme». La base se conserva. Los colores del 3MF son de referencia. Revisa la asignación de filamentos en el laminador.',
  vector: 'Usa rellenos planos para conservar las curvas y huecos del SVG. Convierte el texto y los trazos en contornos y quita enlaces e imágenes externas. Si el diseño es complejo se usará una imagen en píxeles.',
  anfora: 'Prueba «Sorpréndeme» para combinar patrones y colores sin cambiar tus medidas. El relieve se reduce cerca de la boca y del pie. Uso decorativo.',
  infinito: 'Escribe hasta ocho letras o números. El grabado se lee por filas desde arriba. Revisa las bisagras en el laminador antes de imprimir. Falta comprobar el movimiento en una impresión física.',
  clicker: switchTip,
  teclado: switchTip,
  orbita: 'Imprime los aros juntos, sin soportes. Prueba la holgura con tu impresora antes de hacer un lote.',
  riel: 'Imprime en plano y sin soportes. Separa el botón móvil con cuidado una vez fría la pieza.',
  arcoiris: 'Imprime los arcos en plano. Para exponerlos, levántalos y encájalos uno dentro del otro.',
  joyero: 'El cono y la bandeja forman una sola pieza. Imprime con el cono hacia arriba.',
  cables: 'Mide el diámetro exterior del cable y deja holgura. Usa cinta de doble cara para fijar la base al escritorio.',
  brocas: 'Mide el vástago y añade holgura al diámetro interior. Los huecos tienen un fondo de 2.4 mm.',
  medalla: 'Imprime con el texto hacia arriba y pasa una cinta por la ranura. La cinta se añade después.',
  horario: 'Usa un color que contraste con la base. Puedes cambiar de filamento cuando comience el relieve.',
  hotel: 'Identifica las llaves de una habitación de hotel o de una propiedad en renta. Escribe el nombre del alojamiento y el número de habitación. Puedes cambiar de color al comenzar el relieve.',
  estrella: 'Imprime con el nombre hacia arriba y añade un cordón al ojal.',
  casita: 'Distingue las llaves de tu casa con un nombre o número. Puedes cambiar de filamento al comenzar el texto. Coloca la argolla después de imprimir.',
  flecha: 'Elige el sentido de la flecha antes de descargarla. El texto queda en relieve.',

  qr: 'Usa dos colores de alto contraste. Comprueba la lectura con tu celular antes de hacer un lote.',
  litofania:
    'Las partes delgadas dejan pasar más luz. Prueba con una foto de buen contraste y filamento blanco.',
  bloques: 'Pinta sobre la cuadrícula. Cada color se eleva sobre la misma base.',
  florero: 'El modelo ya incluye las paredes y el fondo. Revisa el grosor en el laminador.',
  lampara: 'Solo se genera la pantalla. La base y la iluminación se consiguen por separado.',
  stl: 'Elige un eje e indica la medida final en milímetros. Los otros dos ejes se ajustan en proporción. El archivo exportado contiene la geometría.',
  organizador: 'Las medidas de cada hueco se toman entre las paredes rectas. Las esquinas redondeadas reducen el espacio en los extremos.',
  lapicero: 'Comprueba el diámetro interior de la boca y la profundidad para que tus útiles sobresalgan.',
  maceta: 'El diámetro útil de la boca se mide entre caras. Deja el drenaje en automático o escribe el diámetro que necesitas.',
  cortador: 'Prueba la silueta en plastilina o arcilla.',
  vaso: 'El texto queda grabado para que la superficie siga siendo plana.',
}
const standardPalette = ['#fffaf5', '#192035', '#ff3182', '#e54a36', '#ffad27', '#04b48f', '#3387ff', '#8964e9']
const states = [
  'AGS|Aguascalientes',
  'BC|Baja California',
  'BCS|Baja California Sur',
  'CAMP|Campeche',
  'CHIS|Chiapas',
  'CHIH|Chihuahua',
  'CDMX|Ciudad de México',
  'COAH|Coahuila',
  'COL|Colima',
  'DGO|Durango',
  'EDOMEX|Estado de México',
  'GTO|Guanajuato',
  'GRO|Guerrero',
  'HGO|Hidalgo',
  'JAL|Jalisco',
  'MICH|Michoacán',
  'MOR|Morelos',
  'NAY|Nayarit',
  'NL|Nuevo León',
  'OAX|Oaxaca',
  'PUE|Puebla',
  'QRO|Querétaro',
  'Q.ROO|Quintana Roo',
  'SLP|San Luis Potosí',
  'SIN|Sinaloa',
  'SON|Sonora',
  'TAB|Tabasco',
  'TAMPS|Tamaulipas',
  'TLAX|Tlaxcala',
  'VER|Veracruz',
  'YUC|Yucatán',
  'ZAC|Zacatecas',
].map((x) => x.split('|'))
export const saved = () => read('designs', [])
export let nextImage = ''
export function openImg(data) {
  nextImage = data
  jump('#crear/litofania')
}
export function projects(root) {
  const list = saved()
  root.innerHTML = `<section class="wrap page"><a href="#inicio" class="back">${i('ArrowLeft', 16)} Inicio</a><h1>Mis diseños</h1><p class="sub">Tus proyectos se guardan en este navegador.</p>${
    list.length
      ? `<div class="gallery">${list
          .map((row) => {
            const a = appBy(row.id)
            return `<article class="tool"><a href="#crear/${row.id}/${row.uid}"><div class="thumb">${row.pic ? `<img class="snapshot" alt="" src="${esc(row.pic)}">` : picture(a.img)}</div><div class="tooltxt"><h3>${esc(row.name)}</h3><p>${a.title} · ${new Date(+row.uid).toLocaleDateString('es-MX')}</p></div></a><button class="icon remove" aria-label="Eliminar diseño" data-del="${row.uid}">${i('Trash2', 17)}</button></article>`
          })
          .join('')}</div>`
      : `<div class="empty">${i('FolderOpen', 40)}<h2>Aquí aparecerán tus diseños</h2><p>Entra en un editor y pulsa Guardar para continuar después.</p><a class="btn" href="#apps">Explorar herramientas ${i('ArrowRight')}</a></div>`
  }</section>`
  const opener = document.createElement('button')
  opener.className = 'linebtn'
  opener.innerHTML = i('FolderOpen', 17) + ' Abrir proyecto'
  opener.onclick = () => pickProject()
  const drafts = document.createElement('div')
  $('.sub', root).after(opener, drafts)
  mountDrafts(drafts, 'designs', openProject)
  $$('[data-del]', root).forEach(
    (el) =>
      (el.onclick = () => {
        const id = el.dataset.del,
          d = modal(
            '¿Eliminar este diseño?',
            `<p>Se borrará «${esc(list.find((v) => v.uid === id).name)}» de este navegador.</p><div class="end"><button class="linebtn">Cancelar</button><button class="btn red">Eliminar</button></div>`,
          )
        $('.linebtn', d).onclick = () => d.close()
        $('.red', d).onclick = () => {
          store(
            'designs',
            list.filter((row) => row.uid !== id),
          )
          d.close()
          projects(root)
        }
      }),
  )
}
export function edit(root, id, uid, printing = false) {
  const a = appBy(id),
    m = id === 'stl' ? scaleModel : models[id]
  let row = saved().find((x) => x.uid === uid && x.id === id)
  const defaults = Object.fromEntries(m.fields.map((f) => [f.key, f.value]))
  const isVase = id === 'anfora' || id === 'florero'
  const palette = isVase ? clayColors : standardPalette
  const canTag = nfcTools.includes(id)
  if (canTag) Object.assign(defaults, nfcDefaults, { nfcDiametro: 25 })
  if (id === 'placa') Object.assign(defaults, {
    nfcTipo: 'interno', nfcFondo: 0.4, nfcHolgura: 0.3, nfcBase: false,
  })
  const imported = takeProject(id, uid)
  // Old projects without a surface field were smooth. Only start new ones with relief.
  if (id === 'anfora' && !row && !imported) defaults.acabado = 'rombos'
  if (id === 'imagen' && !row && !imported) defaults.contorno = 'suavizar'
  let p = { ...defaults, ...row?.p, ...imported?.p }
  let sourceFile, syncTarget, fileController, loadingSource = false
  const previewOnly = () => !!p.archivo?.userData?.previewFaces
  const projectName = () =>
    row?.name || p.texto || baseName.replace(/\.(stl|3mf|obj)$/i, '') || imported?.name || a.title
  const projectState = () => ({ id, p: { ...p }, source: sourceFile, name: projectName() })
  function mountProjectOptions() {
    projectOptions(projectState)
  }
  if (canTag && uid === 'nfc') p.nfc = true
  if (id === 'litofania' && nextImage) p.imagen = nextImage
  nextImage = ''
  let live,
    rev = 0,
    timer,
    dead = false,
    baseName = '',
    full = false,
    inputRev = 0,
    showFonts
  root.innerHTML = `<div class="wrap page editor ${canTag ? 'keyStudio' : ''}">
 <div class="trail"><a href="#inicio" class="back">${i('ArrowLeft', 16)} Inicio</a>${i('ChevronRight', 14)}${printing ? '<a href="#imprime">Imprime tu modelo</a>' : '<a href="#apps">Herramientas</a>'}</div>
 <div class="editorTitle"><h1>${printing ? 'Revisa tu modelo' : a.title}</h1>${printing ? '' : fav(id)}<div class="topbuttons">${id === 'stl' ? '' : `<button class="linebtn" id="save">${i('Save', 17)} Guardar</button>`}<button class="linebtn" id="export">${i('Download', 17)} Exportar</button><button class="btn" id="buyModel" disabled>${i('Printer', 17)} ${printing ? 'Cotizar impresión' : 'Cotizar'}</button></div></div>
 <div class="workbench">
 <div class="settings"><div class="settingsHead"><h2>${i('SlidersHorizontal', 18)} Personalizar</h2><button id="reset" class="textbutton">${i('RotateCcw', 15)} Restablecer</button></div>${canTag ? '<div id="tagPanel"></div>' : ''}<div id="studioSettings"></div><div id="fields"></div></div>
 <section class="visual"><div class="stage">
 <div class="canvas"><canvas aria-label="Vista previa del modelo en 3D"></canvas></div>
 <div class="vtop"><div class="designTools" role="group" aria-label="Controles del diseño">
   ${iconButton('RotateCcw', 'Deshacer', 'undoDesign', 'historyButton')}
   ${iconButton('RotateCcw', 'Rehacer', 'redoDesign', 'historyButton')}
   <button id="units" title="Cambiar unidades de la vista"></button>
 </div>${iconButton('Maximize', 'Ampliar vista', 'full')}</div>
 <div class="vright">${iconButton('ZoomIn', 'Acercar', 'plus')}${iconButton('ZoomOut', 'Alejar', 'minus')}${iconButton('Scan', 'Centrar vista', 'fit')}</div>
 <div class="vbottom"><div class="measure"></div><div class="angles"><button data-view="iso">3D</button><button data-view="top">Arriba</button><button data-view="front">Frente</button></div></div>
 <div id="notice" role="status"></div></div>
 <div class="instructions">${i('Hand', 16)} Arrastra para girar <span>·</span> Usa dos dedos o la rueda para acercar</div>
 <div class="hint">${i('Lightbulb', 19)}<span>${printing ? 'Verifica las medidas en milímetros y pulsa Cotizar impresión para confirmar la cantidad.' : tips[id] || 'Revisa la primera capa y las dimensiones en tu laminador antes de imprimir.'}</span></div>
 </section></div></div>`
  const view = viewer($('.canvas'), id),
    notice = $('#notice'),
    exportB = $('#export'),
    saveB = $('#save')
  let latest, openingProject = !!imported
  const auto = createProjectAutosave({
    name: projectName,
    snapshot: () => latest && packProject(latest),
    canSave: () => !!latest,
  })
  const backup = document.createElement('div')
  $('.settingsHead', root).after(backup)
  auto.mount(backup)
  const panel = $('#tagPanel')
  const nfc = canTag ? tagPanel(view, () => p, refresh) : null
  let summarize, initial = p.nfc ? 4 : 0
  const buy = $('#buyModel')
  buy.onclick = () => {
    if (!buy.disabled && live && !previewOnly())
      orderPrint(live.clone(), {
        kind: id,
        name: baseName || a.title + (p.texto ? ' · ' + p.texto : ''),
        nfc: !!p.nfc,
        finish: [
          p.archivo?.userData?.painted ? 'Color del archivo original' : '',
          p.telefono,
          p.estado,
          p.fuente,
          p.nfc ? 'NFC Ø' + p.nfcDiametro + ' mm · ' + p.nfcTipo + ' · ' + p.nfcFondo + ' mm' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      })
  }
  const engine = createEngine(m)
  let ready = false
  const studio = studioSettings($('#studioSettings'), m, () => p, () => {
    if (ready) lock(false)
  })
  const lock = (value) => {
    ready = !value
    const blocked = value || (!previewOnly() && studio.report(live))
    exportB.disabled = blocked
    buy.disabled = blocked || previewOnly()
    const review = $('#reviewOriginal', root)
    if (review) review.disabled = value
    studio.lock(value)
    if (saveB) saveB.disabled = value
    const target = $('.sizeTarget button', root)
    if (target) target.disabled = value
    const proof = $('.qrProof', root)
    if (proof) proof.style.visibility = value ? 'hidden' : ''
    summarize?.()
  }
  const edits = designHistory()
  const undo = $('#undoDesign'), redo = $('#redoDesign'), units = $('#units')
  let inches = read('previewUnit', 'mm') === 'in'
  let dimensions, layoutSize, layoutMode
  const isClicker = id === 'clicker' || id === 'teclado'
  const assembly = isClicker ? clickerGuide(view, (size, layout, mode) => {
    dimensions = size
    layoutSize = layout
    layoutMode = mode
    showUnits()
  }) : null
  function showUnits() {
    units.textContent = inches ? 'in' : 'mm'
    units.setAttribute('aria-label', inches ? 'Mostrar milímetros' : 'Mostrar pulgadas')
    if (dimensions && !$('.stage', root).classList.contains('previewError')) {
      const label = assembly ? (layoutMode === 'ready' ? '≈ ' : 'Impresión · ') : ''
      $('.measure').textContent = label + dimensionsLabel(dimensions, inches)
    }
  }
  units.onclick = () => {
    inches = !inches
    store('previewUnit', inches ? 'in' : 'mm')
    showUnits()
  }
  showUnits()
  function restore(forward) {
    const state = edits.move(forward)
    if (!state) return
    initial = Math.max(0, $$('.stepTitle').findIndex(button => button.getAttribute('aria-expanded') === 'true'))
    p = state
    drawFields()
    refresh(0)
  }
  undo.onclick = () => restore(false)
  redo.onclick = () => restore(true)
  function refresh(delay = 75) {
    edits.record(p)
    undo.disabled = !edits.canUndo
    redo.disabled = !edits.canRedo
    const revision = ++rev
    clearTimeout(timer)
    lock(true)
    if (loadingSource) return
    notice.textContent = ''
    $('.stage', root).classList.remove('previewError')
    timer = setTimeout(async () => {
      try {
        const model = await engine.generatePreview(p)
        if (dead || revision !== rev) {
          dispose(model)
          return
        }
        if (assembly) {
          assembly.show(model, p)
          dispose(live)
        } else {
          view.show(model, size => { dimensions = size })
          showUnits()
        }
        if (imageTools[id]) updateArtwork(model, p)
        if (id === 'qr') drawQR(model.userData.qr.matrix)
        if (id === 'stl') syncTarget?.()
        live = model
        showInks()
        nfc?.update(live)
        notice.textContent = ''
        lock(false)
        if (previewOnly()) {
          latest = null
          openingProject = false
          return
        }
        // Freeze only successfully rendered parameters, never the transient invalid form.
        latest = projectState()
        if (!openingProject && (revision > 1 || (id === 'litofania' && p.imagen && !row))) auto.changed()
        openingProject = false
      } catch (e) {
        if (revision === rev && !dead) {
          $('.stage', root).classList.toggle('previewError', !!live)
          if (live) $('.measure', root).textContent = 'Vista anterior'
          notice.textContent = e.message || 'Revisa los parámetros seleccionados.'
        }
      }
    }, delay)
  }
  const fields = $('#fields')
  function drawQR(matrix) {
    const canvas = $('.qrProof canvas', fields)
    const size = matrix.length + 8
    canvas.width = canvas.height = size * 5
    const ctx = canvas.getContext('2d')
    ctx.scale(5, 5)
    ctx.fillStyle = p.color
    ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = p.tinta
    matrix.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '1') ctx.fillRect(x + 4, y + 4, 1, 1)
    })
  }
  async function takeFile(file, f, buildItem) {
    if (!file) return
    if (/\.impretam$/i.test(file.name)) return openProject(file)
    if (id === 'stl' && f.type === 'file' && /\.(3mf|zip)$/i.test(file.name) && buildItem === undefined)
      return openModelSources((chosen, item) => takeFile(chosen, f, item), [file])
    const ticket = ++inputRev
    fileController?.abort()
    clearTimeout(timer)
    rev++
    loadingSource = true
    lock(true)
    notice.textContent = f.type === 'file' ? 'Abriendo modelo…' : 'Leyendo imagen…'
    try {
      if (f.type === 'file') {
        fileController = new AbortController()
        const active = () => !dead && ticket === inputRev
        const geo = await readGeometry(file, buildItem, active, {
          signal: fileController.signal,
          lowPower: view.lowPower,
          progress: n => { if (active()) notice.textContent = 'Preparando vista ligera… ' + n + ' %' },
        })
        if (dead || ticket !== inputRev) {
          geo.dispose()
          return
        }
        if (
          !geo.attributes.position?.count ||
          geo.attributes.position.array.some((x) => !Number.isFinite(x))
        ) {
          geo.dispose()
          throw Error('No encontramos una malla válida en el archivo.')
        }
        if (sourceFile) {
          auto.reset()
          latest = null
        }
        p.archivo?.dispose?.()
        if (geo.userData.previewFaces || previewOnly()) {
          p = { ...defaults }
          syncTarget = undefined
        }
        p.archivo = geo
        p.buildItem = geo.userData.buildItem
        sourceFile = file
        baseName = file.name
      } else {
        const value = f.type === 'artwork' ? await readArtwork(file, f.svg) : await cleanImg(file)
        if (dead || ticket !== inputRev) return
        p[f.key] = value
        if (f.type === 'artwork') {
          baseName = file.name
          p.paleta = 'original'
          for (let j = 0; j < 3; j++) p['tono' + j] = defaults['tono' + j]
        }
      }
      if (!dead) {
        loadingSource = false
        edits.reset(p)
        drawFields()
        refresh(0)
      }
    } catch (e) {
      if (dead || ticket !== inputRev) return
      loadingSource = false
      const message = e.message || 'No se pudo abrir el archivo.'
      const input = $('input[type=file]', fields)
      if (input) input.value = ''
      if (f.type === 'file' && !p.archivo) notice.textContent = message
      else refresh(0)
      toast(message + (live ? ' Se conserva el diseño anterior.' : ''))
    }
  }
  function takeFiles(files, field) {
    if (id === 'stl' && files?.length > 1)
      return openModelSources((file, item) => takeFile(file, field, item), Array.from(files))
    takeFile(files?.[0], field)
  }
  function showInks(){
    if (!imageTools[id]) return
    for (let i = 0; i < 3; i++) {
      const ink = $('[data-field="tono' + i + '"]', fields)
      if (ink) ink.hidden = p.paleta !== 'manual' || i >= Math.min(p.colores, live?.userData.palette?.length ?? 3)
    }
  }
  let showDetails = false
  const originalHint = id === 'stl' ? $('.hint span', root)?.textContent : ''
  function drawFields() {
    fields.replaceChildren()
    const limited = previewOnly()
    if (id === 'stl') {
      backup.hidden = limited
      $('#studioSettings', root).hidden = limited
      exportB.innerHTML = i('Download', 17) + (limited ? ' Descargar original' : ' Exportar')
      $('.hint span', root).textContent = limited
        ? 'Vista ligera. Las medidas corresponden al STL original. Para editar o cotizar, simplifica una copia a 600 000 triángulos o menos y hasta 32 MB.'
        : originalHint
    }
    const advanced = document.createElement('details')
    if (isClicker) {
      advanced.className = 'buildDetails'
      advanced.open = showDetails
      advanced.innerHTML = '<summary>Ajuste y medidas</summary><p>Usa las medidas iniciales para empezar. Modifica las holguras solo si necesitas ajustar el encaje del interruptor.</p>'
      advanced.ontoggle = () => { showDetails = advanced.open }
    }
    for (let f of m.fields) {
      if (limited && f.type !== 'file') continue
      if (id === 'stl' && f.key === 'color' && p.archivo?.userData?.painted) {
        const note = document.createElement('p')
        note.className = 'small'
        note.textContent = hasFileColors(p.archivo) && !p.archivo.userData.colorPartial
          ? 'Los colores de la vista son de referencia. Abre el 3MF original en el laminador y comprueba los filamentos y los ajustes de impresión.'
          : 'La vista previa puede omitir parte de la pintura. Usa el archivo original para conservarla completa.'
        fields.append(note)
        continue
      }
      let el = document.createElement('div')
      el.className = 'field'
      el.dataset.field = f.key
      const basic = ['forma','teclas','orificio','base','tecla','alterna']
      if (isClicker && !basic.includes(f.key)) advanced.append(el)
      else fields.append(el)
      const val = p[f.key],
        k = 'f-' + f.key
      if (isVase && f.key === 'acabado') {
        surfacePicker(el, f, p, (changes) => {
          Object.assign(p, changes)
          if (changes.color) {
            drawFields()
            $('.finishHeading button',fields).focus({preventScroll:true})
          } else updateVase(fields,p)
          refresh(0)
        })
        continue
      }
      if (f.key === 'fuente') {
        showFonts = fontPicker(el, f, p, () => {
          nfc?.reveal()
          refresh(0)
        })
        continue
      }
      if (f.type === 'custom') {
        f.mount(el, val, (v) => {
          p[f.key] = v
          refresh(32)
        })
        continue
      }
      if (f.type === 'range') {
        if (f.key === 'desague') el.hidden = p.drenaje !== 'si'
        mountParameter(el, f, val, k, (value) => {
          p[f.key] = value
          if (f.key === 'colores') showInks()
          refresh(isVase ? 0 : undefined)
        }, { slider: isVase || f.key === 'contraste' })
        if (id === 'stl' && f.key === 'escala')
          syncTarget = mountSizeTarget(el, () => dimensions, () => p.escala, value => {
            const input = $('#' + k, el)
            input.value = value
            input.dispatchEvent(new Event('change'))
          })
        continue
      }
      let html = `<label for="${k}">${f.label}</label>`
      if (f.type === 'text')
        html += `<input type="text" id="${k}" maxlength="${f.maxLength || 60}" value="${esc(val)}">`
      if (f.type === 'select')
        html += `<select id="${k}">${f.options.map((opt) => `<option value="${opt.value}" ${opt.value === val ? 'selected' : ''}>${opt.label}</option>`).join('')}</select>`
      if (f.type === 'color')
        html += `<div class="colorchoices">${palette.map((c) => `<button class="swatch" title="${c}" aria-label="${f.label} ${c}" data-hex="${c}" style="--sw:${c}"></button>`).join('')}<label class="customColor" title="Otro color" style="--sw:${val}">${i('Plus', 16)}<input type="color" id="${k}" value="${val}"></label></div>`
      if (f.type === 'artwork') {
        const prompt=f.svg?'Abrir SVG · hasta 1 MB':'Abrir PNG o JPG · hasta 12 MB'
        html += `<label class="uploader" for="${k}">${i('Upload',21)}<span>${val?esc(baseName||'Cambiar dibujo'):prompt}</span><input id="${k}" type="file" accept="${f.svg?'image/svg+xml,.svg':'image/png,image/jpeg'}"></label>`
      }
      if (f.type === 'image' || f.type === 'file') {
        html += `<label class="uploader" for="${k}">${val && f.type === 'image' ? `<img src="${esc(val)}" alt="">` : i('Upload', 21)}<span>${val ? (baseName ? esc(baseName) : 'Cambiar foto') : f.type === 'image' ? 'Elige una foto JPG, PNG o WebP' : 'Abre o arrastra STL, 3MF, ZIP u OBJ'}</span><input id="${k}" type="file" accept="${f.type === 'image' ? 'image/jpeg,image/png,image/webp' : '*/*'}"></label>`
      }
      el.innerHTML = html
      if (id === 'qr' && f.key === 'texto')
        el.insertAdjacentHTML('beforeend', `<details class="qrProof">
          <summary>Probar el QR con tu celular</summary>
          <canvas role="img" aria-label="Código QR del diseño actual"></canvas>
          <p>Escanea y confirma el contenido. Repite la prueba con la pieza impresa.</p></details>`)
      if (f.type === 'artwork') artworkGuide(el, val)
      if (id === 'infinito' && f.key === 'texto') cubeGuide(el,view)
      const input = $('#' + k, el)
      if (f.key === 'estado') {
        const choose = document.createElement('button')
        choose.className = 'chooseState textbutton'
        choose.textContent = 'Elegir estado'
        el.prepend(choose)
        choose.onclick = () => {
          const d = modal(
            'Entidades de México',
            '<p>Elige una abreviatura para la placa o escribe tu propio texto en el editor.</p><div class="stateList">' +
              states
                .map(
                  ([code, label]) =>
                    '<button data-state="' + code + '"><b>' + code + '</b>' + label + '</button>',
                )
                .join('') +
              '</div>',
          )
          $$('[data-state]', d).forEach(
            (button) =>
              (button.onclick = () => {
                input.value = button.dataset.state
                input.oninput()
                d.close()
              }),
          )
        }
      }
      if (input.type === 'file') {
        input.onchange = () => {
          const files = Array.from(input.files)
          input.value = ''
          takeFiles(files, f)
        }
        if (id === 'stl') {
          input.accept = '.stl,.3mf,.obj,.zip,.impretam'
          input.multiple = true
          const project = sourceProject(sourceFile)
          if (hasProjectChoices(sourceFile)) {
            const switchPart = document.createElement('button')
            switchPart.className = 'textbutton modelSourceButton'
            switchPart.type = 'button'
            switchPart.innerHTML = i('Layers',16) + ' Cambiar placa o pieza'
            switchPart.onclick = () => openModelSources((file,item) => takeFile(file,f,item), [project])
            el.append(switchPart)
          }
          const info = document.createElement('p')
          info.className = 'small'
          if (limited) info.textContent = p.archivo.userData.previewFaces.toLocaleString('es-MX') +
            ' triángulos · Vista ligera del original, sin cambios de escala ni color.'
          else if (!sourceFile) info.textContent = 'STL binario hasta 160 MB y 3 millones de triángulos. STL ASCII 32 MB, 3MF 80 MB, ZIP 180 MB y OBJ 24 MB.'
          if (sourceFile && /\.(stl|3mf)$/i.test(sourceFile.name)) {
            const review = document.createElement('button')
            review.id = 'reviewOriginal'
            review.className = 'linebtn'
            review.type = 'button'
            review.innerHTML = i('Scan',17) + ' Revisar impresión'
            review.onclick = () => reviewModel(sourceFile, p.buildItem)
            if (!limited) info.textContent = 'La revisión usa las medidas originales. Para imprimir con tus cambios, pulsa Exportar.'
            el.append(review)
            const original = project || sourceFile
            const launch = document.createElement('button')
            launch.className = 'textbutton modelSourceButton'
            launch.type = 'button'
            launch.innerHTML = i('ArrowUpRight',16) + (/\.3mf$/i.test(original.name) ? ' Abrir 3MF original en laminador' : ' Abrir STL original en laminador')
            launch.onclick = () => openSlicerFile(original)
            el.append(launch)
          }
          if (info.textContent) el.append(info)
        }
        continue
      }
      function mark() {
        if (f.type === 'color') {
          $$('.swatch', el).forEach((b) => {
            b.classList.toggle('chosen', b.dataset.hex === input.value)
            b.onclick = () => {
              input.value = b.dataset.hex
              input.oninput()
            }
          })
          $('.customColor', el).style.setProperty('--sw', input.value)
          $('.customColor', el).classList.toggle('chosen', !palette.includes(input.value))
        }
      }
      mark()
      input.oninput = () => {
        p[f.key] = input.value
        if (f.key === 'drenaje') $('[data-field="desague"]', fields).hidden = input.value !== 'si'
        if (f.key === 'paleta' && p.paleta === 'manual' && live?.userData.palette) {
          const inks = live.userData.palette
          if (inks.every((_, j) => p['tono' + j] === defaults['tono' + j])) {
            inks.forEach((hex, j) => { p['tono' + j] = hex })
            drawFields()
          }
        }
        if (f.key === 'paleta') showInks()
        if (isVase) updateVase(fields,p)
        if (id === 'infinito') updateCube(p)
        if (f.key === 'texto') showFonts?.()
        if (f.type === 'text' || f.type === 'color') nfc?.reveal()
        if (f.key === 'forma' && canTag) nfc.fit()
        mark()
        refresh()
      }
    }
    if (isClicker) fields.append(advanced)
    if (isVase) {
      $('.field[data-field="acabado"]',fields).after($('.field[data-field="color"]',fields))
      updateVase(fields,p)
    }
    if (id === 'infinito') updateCube(p)
    showInks()
    if (canTag) {
      summarize = keySteps(id,p,nfc,initial,panel)
      initial = 0
    }
  }
  drawFields()
  refresh(0)
  const drop = m.fields.find((f) => ['image', 'file', 'artwork'].includes(f.type))
  if (id === 'stl') {
    const file = imported?.source || takeQueuedModel()
    if (file) takeFile(file, drop, imported ? (p.buildItem ?? -1) : takeBuildItem(file))
  }
  if (drop) {
    $('.workbench').ondragover = (e) => e.preventDefault()
    $('.workbench').ondrop = (e) => {
      e.preventDefault()
      takeFiles(e.dataTransfer.files, drop)
    }
  }
  $('#reset').onclick = () => {
    inputRev++
    fileController?.abort()
    loadingSource = false
    if (imageTools[id]) baseName = ''
    p = { ...defaults, ...(p.archivo ? { archivo: p.archivo, buildItem: p.buildItem } : {}) }
    drawFields()
    refresh(0)
    if (nfc) nfc.reset()
    else view.reset()
  }
  $('#plus').onclick = () => view.zoom(1.23)
  $('#minus').onclick = () => view.zoom(0.813)
  $('#fit').onclick = () => (nfc ? nfc.fit() : view.reset())
  $$('[data-view]').forEach(
    (b) => (b.onclick = () => (nfc ? nfc.aim(b.dataset.view) : view.reset(b.dataset.view))),
  )
  function expand() {
    full = !full
    $('.stage').classList.toggle('big', full)
    document.body.classList.toggle('enlarged', full)
    $('#full').innerHTML = i(full ? 'Minimize' : 'Maximize')
    $('#full').title = full ? 'Salir de vista ampliada' : 'Ampliar vista'
    $('#full').setAttribute('aria-label', $('#full').title)
  }
  const key = (e) => {
    if (e.key === 'Escape' && full) expand()
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || $('#dialog').open ||
      e.target.closest?.('input:not([type=range]),textarea,[contenteditable]')) return
    const keyName = e.key.toLowerCase()
    if (keyName !== 'z' && keyName !== 'y') return
    e.preventDefault()
    restore(keyName === 'y' || e.shiftKey)
  }
  document.addEventListener('keydown', key)
  $('#full').onclick = expand
  if (saveB)
    saveB.onclick = () => {
      const d = modal(
        'Guardar diseño',
        `<form id="storeForm"><label class="saveLabel">Nombre del proyecto<input id="dn" value="${esc(row?.name || a.title + (p.texto ? ' · ' + p.texto : ''))}" maxlength="65" required></label><p>Quedará en Mis diseños en este navegador.</p><div class="end">${row ? '<button class="linebtn" value="copy">Guardar copia</button>' : ''}<button class="btn" value="save">Guardar</button></div></form>`,
      )
      $('#dn').select()
      $('#storeForm').onsubmit = (e) => {
        e.preventDefault()
        const name = $('#dn').value.trim()
        if (!name) return
        const pic = document.createElement('canvas')
        pic.width = 376
        pic.height = 250
        const src = $('.canvas canvas'),
          ratio = Math.min(pic.width / src.width, pic.height / src.height)
        pic
          .getContext('2d')
          .drawImage(
            src,
            (pic.width - src.width * ratio) / 2,
            (pic.height - src.height * ratio) / 2,
            src.width * ratio,
            src.height * ratio,
          )
        const obj = {
          name,
          uid: e.submitter?.value === 'copy' ? Date.now() + '' : row?.uid || Date.now() + '',
          id,
          p: { ...p },
          pic: pic.toDataURL('image/webp', 0.8),
        }
        if (store('designs', [obj, ...saved().filter((x) => x.uid !== obj.uid)])) {
          if (e.submitter?.value === 'copy') auto.reset()
          row = obj
          latest = projectState()
          auto.changed()
          d.close()
          toast('Proyecto guardado en Mis diseños')
          try {
            history.replaceState(null, '', '#crear/' + id + '/' + obj.uid)
          } catch {}
        } else toast('No queda espacio local. Descarga el archivo o libera espacio.')
      }
    }
  exportB.onclick = () => {
    if (previewOnly()) return download(sourceFile, sourceFile.name)
    const name = (row?.name || p.texto || baseName?.replace(/\.(stl|3mf|obj|svg|png|jpe?g)$/i, '') || id)
      .replace(/[^\p{L}0-9_-]/gu, '_')
      .slice(0, 50)
    const tag = live.userData.nfc
    const note = tag
      ? `<p class="small"><b>NFC · Ø ${p.nfcDiametro} mm</b><br>${esc(pocketMessage(tag))} El archivo incluye el hueco para tu etiqueta física.</p>`
      : ''
    exportOptions({
      title: 'Exportar diseño',
      onQuote: () => buy.click(),
      info: `<p>${a.title} · ${assembly ? 'Piezas para imprimir · ' + dimensionsLabel(layoutSize, inches) : $('.measure').textContent}</p>${note}${studio.exportDetails()}`,
      prefix: name && name !== id ? `IMPRETAM-${id}-${name}` : `IMPRETAM-${id}`,
      model: live.clone(),
      original: id === 'stl' ? sourceProject(sourceFile) || (/\.3mf$/i.test(sourceFile?.name) ? sourceFile : undefined) : undefined,
      onProject: mountProjectOptions,
    })
  }
  return () => {
    auto.dispose()
    fileController?.abort()
    dead = true
    engine.dispose()
    studio.close()
    if (assembly) {
      assembly.stop()
      dispose(live)
    }
    clearTimeout(timer)
    document.removeEventListener('keydown', key)
    document.body.classList.remove('enlarged')
    p.archivo?.dispose?.()
    view.close()
  }
}
