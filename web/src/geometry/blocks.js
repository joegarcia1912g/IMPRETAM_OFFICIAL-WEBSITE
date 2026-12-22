import * as THREE from 'three'
import { createElement, Eraser, Undo2, Trash2 } from 'lucide'

const N = 18,
  count = N * N
const palette = {
  k: ['#28203c', 'Tinta'],
  w: ['#ffffff', 'Blanco'],
  b: ['#a62b65', 'Frambuesa'],
  r: ['#f74678', 'Sandía'],
  s: ['#ff89b6', 'Rosa'],
  p: ['#ffc5d8', 'Rosa pastel'],
  o: ['#f28e2e', 'Naranja'],
  y: ['#ffda51', 'Amarillo'],
  g: ['#6fd78b', 'Verde'],
  t: ['#147b62', 'Jade'],
  c: ['#47acf2', 'Azul'],
  l: ['#9964ec', 'Violeta'],
}
const presets = {
  Ajolote: [
    '.........',
    '.........',
    '..b......',
    '.brb.....',
    '.brbb.bbb',
    '..brrbppp',
    '...bbpppp',
    '.bbbppppp',
    'brrbppwkp',
    'brrbppkkp',
    '.bbbpsspp',
    '...bppppk',
    '..brbpppp',
    '.brbbssss',
    '.brb.bbbb',
    '..b......',
    '.........',
    '.........',
  ],
  Gato: [
    '.........',
    '.kk......',
    '.kok.....',
    '.kook....',
    '.koookkkk',
    '.kosookoo',
    '.kooooooo',
    '.kooowoow',
    'kwooookko',
    'kwwwookkw',
    'kwwwwwwwr',
    'kkwwwwwkw',
    'kwwwwwkwk',
    '.kwwwwwww',
    '..kkkkkkk',
    '....rrooy',
    '.........',
    '.........',
  ],
  Cactus: [
    '.........',
    '........r',
    '.......ry',
    '........r',
    '.......tt',
    '......tgg',
    '...tt.tgg',
    '..tggttkg',
    '..tggttsg',
    '..tggttgk',
    '...tggggg',
    '....tttgg',
    '......tgg',
    '....bbbbb',
    '....booyo',
    '.....booo',
    '.....bbbb',
    '.........',
  ],
}
// Each swatch and each brush height occupies one character. Both planes
// travel together through saved projects, history entries and the 3D builder.
function encode(rows) {
  const colors = rows.map((r) => r + [...r].reverse().join('')).join('')
  return colors + '/' + [...colors].map((k) => ('wkr'.includes(k) ? '2' : '1')).join('')
}
const templates = Object.fromEntries(Object.entries(presets).map(([key, rows]) => [key, encode(rows)]))
const blank = '.'.repeat(count) + '/' + '1'.repeat(count)
function unpack(data) {
  if (typeof data !== 'string' || data.length !== count * 2 + 1) data = templates.Ajolote
  const pixels = data
    .slice(0, count)
    .split('')
    .map((key) => (palette[key] ? key : '.'))
  const levels = data
    .slice(count + 1)
    .split('')
    .map((k) => ([1, 2, 3].includes(+k) ? +k : 1))
  return { pixels, levels }
}
function paint(ctx, state, guides = false) {
  const size = ctx.canvas.width / N
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  for (let i = 0; i < count; i++) {
    const x = (i % N) * size,
      y = Math.floor(i / N) * size
    const fill = palette[state.pixels[i]]?.[0],
      level = state.levels[i]
    if (!fill && !guides) continue
    ctx.fillStyle = fill || '#f7f6fd'
    ctx.fillRect(x, y, size, size)
    if (!guides) continue
    if (fill && level > 1) {
      ctx.fillStyle = '#00000029'
      ctx.fillRect(x, y + size - 2 * level, size, 2 * level)
      ctx.fillStyle = '#ffffff49'
      ctx.fillRect(x, y, size, 1.4 * level)
    }
    ctx.strokeStyle = fill ? '#14153618' : '#14153612'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1)
  }
}

function mount(el, initialValue, onChange) {
  el.innerHTML = `
    <style>
      .pxlab { display:grid; grid-column:1/-1; grid-template-columns:minmax(0,1fr); gap:10px; width:100%; min-width:0; color:var(--ink); font:inherit; }
      .pxlab button { cursor:pointer; color:var(--ink); background:var(--paper); border:1px solid var(--line); display:flex; align-items:center; justify-content:center; gap:4px; font:inherit; font-size:11px; font-weight:650; border-radius:9px; line-height:1.2; margin:0; min-height:32px; min-width:0; padding:3px; }
      .pxlab button:hover:not(:disabled), .pxlab button[aria-pressed=true] { border-color:var(--accent); color:var(--accent); background:color-mix(in srgb, var(--accent) 8%, var(--paper)); }
      .pxlab button:disabled { opacity:.43; cursor:default; }
      .pxlab button:focus-visible, .pxlab canvas:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
      .pxlab .px-row { display:grid; grid-template-columns:repeat(3,1fr); gap:5px; }
      .pxlab .px-tiles canvas { width:24px; height:24px; image-rendering:pixelated; }
      .pxlab .px-tiles button { min-height:37px; }
      .pxlab .px-board { width:100%; height:auto; aspect-ratio:1; border:1px solid var(--line); border-radius:9px; display:block; touch-action:none; cursor:crosshair; user-select:none; }
      .pxlab .px-board.erasing { cursor:cell; }
      .pxlab .px-palette { display:grid; grid-template-columns:repeat(6,1fr); gap:6px; }
      .pxlab .px-palette button { background:var(--paint)!important; border:1px solid #38305229; min-height:26px; border-radius:8px; }
      .pxlab .px-palette button[aria-pressed=true] { outline:2px solid var(--ink); outline-offset:1px; box-shadow:inset 0 0 0 2px var(--paper); }
      .pxlab .px-palette button:hover { transform:scale(1.05); }
      .pxlab .px-levels { display:flex; align-items:center; gap:5px; }
      .pxlab .px-levels span { flex:1; font-size:12px; font-weight:600; }
      .pxlab .px-levels button { flex:0 1 15%; min-height:28px; font-size:12px; }
      .pxlab .px-help { font-size:11px; color:var(--muted); line-height:1.42; font-weight:500; }
    </style>
    <div class="pxlab">
      <div class="px-row px-tiles" role="group" aria-label="Plantillas"></div>
      <div class="px-palette" role="group" aria-label="Color del pincel"></div>
      <div class="px-levels" role="group" aria-label="Altura del pincel"><span>Altura del pincel</span></div>
      <canvas class="px-board" width="576" height="576" tabindex="0" aria-label="Dibujo de bloques. Usa las flechas para moverte y espacio para pintar."></canvas>
      <div class="px-row px-tools"></div>
      <span class="px-help">Toca o arrastra para pintar. Usa 2× o 3× para levantar los bloques y darles volumen.</span>
    </div>`
  const canvas = el.querySelector('.px-board'),
    ctx = canvas.getContext('2d')
  let state = unpack(initialValue),
    brush = 'c',
    level = 1,
    active = null,
    previous = null
  let start = '',
    savedBrush = brush,
    crosshair = null
  const history = []
  const serialize = () => state.pixels.join('') + '/' + state.levels.join('')
  const button = (where, label, handler, icon) => {
    const b = document.createElement('button')
    b.type = 'button'
    if (icon) b.append(createElement(icon, { width: 14, height: 14, 'stroke-width': 2 }))
    if (label) b.append(label)
    b.addEventListener('click', handler)
    el.querySelector('.' + where).append(b)
    return b
  }
  function redraw() {
    paint(ctx, state, true)
    if (crosshair !== null) {
      const s = canvas.width / N,
        x = (crosshair % N) * s,
        y = Math.floor(crosshair / N) * s
      ctx.lineWidth = 5
      ctx.strokeStyle = '#fff'
      ctx.strokeRect(x + 3, y + 3, s - 6, s - 6)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#211433'
      ctx.strokeRect(x + 3, y + 3, s - 6, s - 6)
    }
  }
  function refresh() {
    const current = serialize()
    templatesUI.forEach(([b, key]) =>
      b.setAttribute('aria-pressed', String(current === templates[key])),
    )
    swatches.forEach(([b, k]) => b.setAttribute('aria-pressed', String(brush === k)))
    levels.forEach(([b, n]) => b.setAttribute('aria-pressed', String(level === n)))
    erase.setAttribute('aria-pressed', String(brush === '.'))
    canvas.classList.toggle('erasing', brush === '.')
    undo.disabled = !history.length
    clear.disabled = current === blank
    redraw()
  }
  function commit(old) {
    if (old === serialize()) return
    history.push(old)
    if (history.length > 64) history.shift()
    refresh()
    onChange(serialize())
  }
  function replace(value) {
    const old = serialize()
    state = unpack(value)
    commit(old)
  }
  const templatesUI = Object.keys(templates).map((key) => {
    const b = button('px-tiles', key, () => replace(templates[key]))
    const sample = document.createElement('canvas')
    sample.width = sample.height = N
    b.prepend(sample)
    paint(sample.getContext('2d'), unpack(templates[key]))
    return [b, key]
  })
  const swatches = Object.entries(palette).map(([key, [hex, name]]) => {
    const b = button('px-palette', '', () => {
      brush = savedBrush = key
      refresh()
    })
    b.setAttribute('aria-label', name)
    b.title = name
    b.style.setProperty('--paint', hex)
    return [b, key]
  })
  const levels = [1, 2, 3].map((n) => [
    button('px-levels', n + '×', () => {
      level = n
      brush = savedBrush
      refresh()
    }),
    n,
  ])
  const erase = button(
    'px-tools',
    'Borrador',
    () => {
      brush = brush === '.' ? savedBrush : '.'
      refresh()
    },
    Eraser,
  )
  const undo = button(
    'px-tools',
    'Deshacer',
    () => {
      if (history.length) {
        state = unpack(history.pop())
        refresh()
        onChange(serialize())
      }
    },
    Undo2,
  )
  const clear = button('px-tools', 'Vaciar', () => replace(blank), Trash2)
  function put(i) {
    state.pixels[i] = brush
    state.levels[i] = brush === '.' ? 1 : level
  }
  function stroke(e) {
    const box = canvas.getBoundingClientRect()
    const cell = (v, origin, size) =>
      Math.max(0, Math.min(N - 1, Math.floor(((v - origin) / size) * N)))
    const x = cell(e.clientX, box.left, box.width),
      y = cell(e.clientY, box.top, box.height)
    const [x0, y0] = previous || [x, y]
    const d = Math.max(1, Math.abs(x - x0), Math.abs(y - y0))
    for (let i = 1; i <= d; i++)
      put(Math.round(x0 + ((x - x0) * i) / d) + N * Math.round(y0 + ((y - y0) * i) / d))
    previous = [x, y]
    redraw()
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (active !== null || e.button !== 0) return
    crosshair = null
    active = e.pointerId
    start = serialize()
    previous = null
    canvas.setPointerCapture(active)
    stroke(e)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === active) stroke(e)
  })
  function end(e) {
    if (e.pointerId === active) {
      active = null
      commit(start)
    }
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, end)
  canvas.addEventListener('keydown', (e) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: N, ArrowUp: -N }
    if (e.key in delta) {
      e.preventDefault()
      crosshair = Math.min(count - 1, Math.max(0, (crosshair ?? 0) + delta[e.key]))
      redraw()
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      const old = serialize()
      put(crosshair ?? 0)
      commit(old)
    }
  })
  canvas.addEventListener('blur', () => {
    crosshair = null
    redraw()
  })
  refresh()
}

// Closed bevelled blocks are batched by filament color. A fine seam
// maintains separate edges at diagonal corners. All tiles touch the base.
function build(p = {}) {
  const state = unpack(p.pixels)
  const size = Math.max(45, Math.min(160, +p.tamano || 90))
  const unit = (size - 4) / N,
    thickness = 2,
    rise = Math.max(0.8, Math.min(5, +p.relieve || 2))
  const result = new THREE.Group()
  function batch(name, fill) {
    const pos = [],
      idx = []
    function join(a, b) {
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length
        idx.push(a[i], a[j], b[j], a[i], b[j], b[i])
      }
    }
    function box(x, y, z, width, height, corner, segments, bevel) {
      const vertex = (u, v, h) => pos.push(u, v, h) / 3 - 1
      function outline(h, inset) {
        const loop = []
        for (let j = 0; j < 4; j++)
          for (let i = 0; i <= segments; i++) {
            const a = (Math.PI / 2) * (j + i / segments)
            const dx = (j === 0 || j === 3 ? 1 : -1) * (width / 2 - corner)
            const dy = (j < 2 ? 1 : -1) * (width / 2 - corner)
            loop.push(
              vertex(
                x + dx + (corner - inset) * Math.cos(a),
                y + dy + (corner - inset) * Math.sin(a),
                h,
              ),
            )
          }
        return loop
      }
      const bottom = outline(z, 0),
        shoulder = outline(z + height - bevel, 0),
        top = outline(z + height, bevel)
      join(bottom, shoulder)
      join(shoulder, top)
      const a = vertex(x, y, z),
        b = vertex(x, y, z + height)
      for (let i = 0; i < top.length; i++) {
        const j = (i + 1) % top.length
        idx.push(a, bottom[j], bottom[i], b, top[i], top[j])
      }
    }
    function add() {
      if (!idx.length) return
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geo.setIndex(idx)
      geo.computeVertexNormals()
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: fill, roughness: 0.6, flatShading: true }),
      )
      mesh.name = name
      result.add(mesh)
    }
    return { box, add }
  }
  const base = batch('Base', p.color || '#eae5ff')
  base.box(0, 0, 0, size, thickness, Math.min(5, size * 0.055), 8, 0.45)
  base.add()
  const batches = {}
  for (let i = 0; i < count; i++) {
    const key = state.pixels[i]
    if (key === '.') continue
    const [fill, label] = palette[key]
    const mesh = (batches[key] ??= batch(label, fill))
    const x = ((i % N) - (N - 1) * 0.5) * unit,
      y = ((N - 1) * 0.5 - Math.floor(i / N)) * unit
    const bevel = Math.min(0.32, unit * 0.067)
    mesh.box(x, y, thickness, unit - 0.035, state.levels[i] * rise, bevel + 0.055, 1, bevel)
  }
  Object.values(batches).forEach((b) => b.add())
  const used = state.pixels.filter(key => key !== '.').length
  result.userData.emptyDrawing = !used
  result.userData.printNote = `${used} de ${count} celdas pintadas · bloque de ${+(unit - 0.035).toFixed(2)} mm de ancho`
  return result
}

export const blocks = {
  fields: [
    { key: 'pixels', type: 'custom', label: 'Dibujo de bloques', value: templates.Ajolote, mount },
    {
      key: 'tamano',
      label: 'Ancho de placa',
      type: 'range',
      value: 90,
      min: 45,
      max: 160,
      step: 1,
      unit: 'mm',
    },
    {
      key: 'relieve',
      label: 'Altura de un bloque',
      type: 'range',
      value: 2,
      min: 0.8,
      max: 5,
      step: 0.2,
      unit: 'mm',
    },
    { key: 'color', label: 'Color de la placa', type: 'color', value: '#eae5ff' },
  ],
  build,
}
