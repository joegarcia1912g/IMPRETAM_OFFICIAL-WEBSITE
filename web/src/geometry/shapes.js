import * as THREE from 'three'
import qrcode from 'qrcode-generator'
import { surfaceDepth, surfaceField } from './ceramic-surface.js'

// All model coordinates are millimetres; the bed lies in XY at z = 0.
const TAU = Math.PI * 2
const { sin, cos, max, min, abs } = Math
const range = (key, label, value, min, max, step = 1, unit = 'mm') => ({
  key,
  label,
  type: 'range',
  value,
  min,
  max,
  step,
  unit,
})
const choice = (key, label, opts) => ({
  key,
  label,
  type: 'select',
  value: Object.keys(opts)[0],
  options: Object.entries(opts).map(([value, label]) => ({ value, label })),
})
const color = (value, key = 'color', label = 'Color') => ({ key, label, type: 'color', value })
const wall = (v = 2) => range('pared', 'Grosor de pared', v, 1.2, 3.6, 0.2)
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const model = (fields, make) => ({
  fields,
  build(params = {}) {
    const p = Object.fromEntries(
      fields.map((f) => [
        f.key,
        f.type === 'range'
          ? min(f.max, max(f.min, Number.isFinite(+params[f.key])
            ? (f.step >= 1 ? Math.round(+params[f.key]) : +params[f.key]) : f.value))
          : (params[f.key] ?? f.value),
      ]),
    )
    return make(p)
  },
})
const group = (...meshes) => {
  const result = new THREE.Group()
  if (meshes.length) result.add(...meshes)
  return result
}

const mm = value => +value.toFixed(2)
// Diameter of the largest centered circle at this opening, including flat
// sides and grooves. The diameter between opposite vertices can overstate it.
function opening(mesh, ring) {
  const pos = mesh.geometry.attributes.position
  let radius = Infinity
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const x = pos.getX(a), y = pos.getY(a)
    const dx = pos.getX(b) - x, dy = pos.getY(b) - y
    const t = max(0, min(1, -(x * dx + y * dy) / (dx * dx + dy * dy)))
    radius = min(radius, Math.hypot(x + t * dx, y + t * dy))
  }
  return mm(2 * radius)
}

// Circuits are ordered counter-clockwise as seen from above. A strip runs
// up the outside, across the lip, and down the inside of a hollow piece.
function meshBuilder() {
  const pos = [],
    idx = []
  const vertex = (x, y, z) => pos.push(x, y, z) / 3 - 1
  const face = (a, b, c) => idx.push(a, b, c)
  const loop = (path, z) => path.map(([x, y]) => vertex(x, y, z))
  function strip(a, b, other = false) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      if (other) {
        face(a[i], a[j], b[i])
        face(b[i], a[j], b[j])
      } else {
        face(a[i], a[j], b[j])
        face(a[i], b[j], b[i])
      }
    }
  }
  function fan(ids, x, y, z, down = false) {
    const center = vertex(x, y, z)
    for (let i = 0; i < ids.length; i++) {
      const a = ids[i],
        b = ids[(i + 1) % ids.length]
      if (down) face(center, b, a)
      else face(center, a, b)
    }
  }
  function cap(outer, holes = [], down = false) {
    const path = (ids) => ids.map((i) => new THREE.Vector2(pos[3 * i], pos[3 * i + 1]))
    const all = outer.concat(...holes)
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(path(outer), holes.map(path))) {
      face(all[a], all[down ? c : b], all[down ? b : c])
    }
  }
  function finish(name, color, props = {}) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.66, flatShading: true, ...props })
    const obj = new THREE.Mesh(geo, mat)
    obj.name = name
    return obj
  }
  return { vertex, face, loop, strip, fan, cap, finish }
}

// A complete contour stack, with aligned inner and outer spirals. The
// side wall has a constant radial thickness, independent of the flute.
function vessel(p, kind) {
  const g = meshBuilder(),
    H = p.alto,
    R = p.diametro / 2,
    t = p.pared
  const lamp = kind === 'lampara',
    vase = kind === 'florero'
  const smooth = vase && p.acabado === 'liso'
  const twist = smooth ? 0 : (p.giro * TAU) / 360
  const n = smooth ? 96 : p.canales * 12
  const depth = min(2.7, R * 0.083, (R * 1.24) / p.canales) * (vase ? p.relieve / 2.7 : 1)
  const base = lamp ? 0 : Math.max(2, t)
  function profile(x) {
    if (lamp) return 0.69 + 0.31 * Math.sin(Math.PI * (0.23 + 0.77 * x))
    if (!vase) return 0.9 + 0.1 * x
    if (x < 0.35) return 0.64 + 0.36 * sin((Math.PI * x) / 0.7)
    if (x < 0.88) return 0.74 + 0.26 * cos((Math.PI * (x - 0.35)) / 0.53)
    return 0.48 + 0.044 * (1 - cos((Math.PI * (x - 0.88)) / 0.12))
  }
  function ring(z, inset) {
    const x = z / H,
      rr = R * profile(x) - inset
    return list(n, (i) => {
      const angle = (TAU * i) / n,
        a = angle + twist * x
      const groove = lamp ? (0.5 - 0.5 * cos(angle * p.canales)) ** 2
        : surfaceDepth(vase ? p.acabado : 'petalos', angle, x, p.canales)
      const r = rr - depth * groove
      return g.vertex(r * cos(a), r * sin(a), z)
    })
  }
  const detail = vase && ['olas', 'espiga', 'rombos'].includes(p.acabado) ? 108 : 0
  const stepCount = max(detail, Math.ceil(42 + abs(twist) * 16))
  const zlist = list(
    stepCount + 1,
    (i) => base + (H - base) * (1 - cos((Math.PI * i) / stepCount)) * 0.5,
  )
  const outer = zlist.map((z) => ring(z, 0)),
    inner = zlist.map((z) => ring(z, t))
  for (let i = 0; i < stepCount; i++) {
    g.strip(outer[i], outer[i + 1])
    g.strip(inner[i + 1], inner[i], true)
  }
  g.strip(outer[stepCount], inner[stepCount])
  if (lamp) g.strip(inner[0], outer[0])
  else {
    const foot = ring(0, 0.55),
      bevel = ring(0.55, 0)
    g.fan(foot, 0, 0, 0, true)
    g.strip(foot, bevel)
    g.strip(bevel, outer[0])
    g.fan(inner[0], 0, 0, base)
  }
  const name = vase ? 'Florero' : lamp ? 'Pantalla' : 'Lapicero'
  const mesh = g.finish(name, p.color, { flatShading: false, roughness: 0.52 })
  const result = group(mesh)
  const top = opening(mesh, inner[stepCount])
  result.userData.printNote = lamp
    ? `Aberturas interiores · arriba Ø ${top} mm · abajo Ø ${opening(mesh, inner[0])} mm`
    : `Boca interior Ø ${top} mm · profundidad ${mm(H - base)} mm`
  return result
}

function planter(p) {
  const g = meshBuilder(),
    H = p.alto,
    n = p.lados,
    R = p.diametro / 2
  const base = max(2.4, p.pared),
    rim = H - 4
  const circuit = (r, a, z) =>
    list(n, (i) => {
      const theta = (TAU * i) / n + a
      return g.vertex(r * cos(theta), r * sin(theta), z)
    })
  const first = circuit(R * 0.76, 0, 0)
  let prev = first
  const rings = []
  for (let i = 0; i <= p.filas; i++) {
    const t = i / p.filas
    const r = R * (0.76 + 0.24 * t)
    const z = base + (rim - base) * t
    const a = ((i % 2) * Math.PI) / n
    const out = circuit(r, a, z),
      inside = circuit(r - p.pared, a, z)
    g.strip(prev, out, !!(i % 2))
    if (i > 0) g.strip(inside, rings[i - 1], !(i % 2))
    rings.push(inside)
    prev = out
  }
  const angle = ((p.filas % 2) * Math.PI) / n
  const edge = circuit(R, angle, H - 0.6),
    top = circuit(R - 0.6, angle, H)
  const lip = circuit(R - p.pared, angle, H)
  g.strip(prev, edge)
  g.strip(edge, top)
  g.strip(top, lip)
  g.strip(lip, rings.at(-1))
  let drain = 0
  if (p.drenaje === 'si') {
    const r = p.desague ? p.desague / (2 * cos(Math.PI / n)) : min(5, R * 0.145)
    drain = mm(2 * r * cos(Math.PI / n))
    const hole = circuit(r, 0, base),
      exit = circuit(r, 0, 0)
    g.strip(rings[0], hole)
    g.strip(hole, exit)
    g.strip(exit, first)
  } else {
    g.fan(first, 0, 0, 0, true)
    g.fan(rings[0], 0, 0, base)
  }
  const mesh = g.finish('Maceta', p.color)
  const result = group(mesh)
  result.userData.printNote = 'Boca interior Ø ' + opening(mesh, lip) + ' mm · ' +
    (drain ? 'drenaje Ø ' + drain + ' mm' : 'sin drenaje')
  return result
}

function rounded(w, h, r, x = 0, y = 0, n = 8) {
  return list(4 * (n + 1), (i) => {
    const k = Math.floor(i / (n + 1))
    const a = Math.PI * 0.5 * (k + (i % (n + 1)) / n)
    return [
      x + (k === 0 || k === 3 ? 1 : -1) * (w / 2 - r) + r * cos(a),
      y + (k < 2 ? 1 : -1) * (h / 2 - r) + r * sin(a),
    ]
  })
}

function organizer(p) {
  const g = meshBuilder(),
    W = p.ancho,
    D = p.fondo,
    H = p.alto,
    t = p.pared
  const r = min(8, (D / p.filas - 2 * t) * 0.32, (W / p.columnas - 2 * t) * 0.32)
  const outer = (z, o = 0) => g.loop(rounded(W - 2 * o, D - 2 * o, r + t - o), z)
  const a = outer(0, 1),
    b = outer(1),
    c = outer(H - 0.4),
    d = outer(H, 0.4)
  g.fan(a, 0, 0, 0, true)
  g.strip(a, b)
  g.strip(b, c)
  g.strip(c, d)
  const holes = []
  const w = (W - t) / p.columnas - t,
    h = (D - t) / p.filas - t
  for (let row = 0; row < p.filas; row++)
    for (let col = 0; col < p.columnas; col++) {
      const x = (col - (p.columnas - 1) / 2) * (w + t),
        y = (row - (p.filas - 1) / 2) * (h + t)
      const hole = (z, o = 0) => g.loop(rounded(w + 2 * o, h + 2 * o, r + o, x, y), z)
      const top = hole(H, 0.32),
        inner = hole(H - 0.32),
        lower = hole(t + 0.35),
        floor = hole(t, -0.35)
      holes.push(top)
      g.strip(top, inner)
      g.strip(inner, lower)
      g.strip(lower, floor)
      g.fan(floor, x, y, t)
    }
  g.cap(d, holes)
  const result = group(g.finish('Organizador', p.color))
  result.userData.printNote = `${p.columnas * p.filas} ${holes.length === 1 ? 'hueco' : 'huecos'} de ${mm(w)} × ${mm(h)} mm · profundidad ${mm(H - t)} mm`
  return result
}

// Sweep continuous contours for a rounded, raised gripping flange and
// a thin cutting edge. The profiles stay star-shaped about the origin.
function cutter(p) {
  const g = meshBuilder(),
    R = p.tamano / 2,
    H = p.alto,
    t = p.pared
  const n = 300
  const path = list(n, (i) => {
    const a = (TAU * i) / n
    let r
    if (p.forma === 'estrella') r = 0.778 + (0.222 * Math.asin(0.996 * sin(5 * a))) / Math.asin(0.996)
    else if (p.forma === 'flor') r = 0.7 + 0.3 * ((1 + cos(6 * a)) / 2) ** 0.53
    else if (p.forma === 'corazon') {
      const s = sin(a)
      r =
        0.71 +
        0.15 * s +
        0.15 * abs(cos(a)) -
        0.47 * Math.exp(-13 * (1 - s)) +
        0.36 * (1 - Math.sqrt((1 + s) * 0.5)) ** 4
    } else r = 1
    return [R * r, a]
  })
  const loop = (z, o) =>
    g.loop(
      path.map(([r, a]) => [(r + o) * cos(a), (r + o) * sin(a)]),
      z,
    )
  const rings = [
    loop(0, 0),
    loop(0, t + p.agarre),
    loop(2, t + p.agarre),
    loop(2.55, t + p.agarre - 0.55),
    loop(2.55, t),
    loop(H - 2, t),
    loop(H, p.filo),
    loop(H, 0),
  ]
  rings.forEach((a, i) => g.strip(a, rings[(i + 1) % rings.length]))
  const result = group(g.finish('Cortador', p.color))
  const span = values => mm(max(...values) - min(...values))
  result.userData.printNote = `Corte interior ${span(path.map(([r,a]) => r * cos(a)))} × ${span(path.map(([r,a]) => r * sin(a)))} mm · filo ${p.filo} mm`
  return result
}

function qrPlate(p) {
  const code = qrcode(0, 'M')
  const s = String(p.texto).trim().normalize('NFC')
  if (!s) throw Error('Escribe un enlace o texto para generar el código QR.')
  // qrcode-generator's built-in converter masks each code unit to one byte.
  code.addData(String.fromCharCode(...new TextEncoder().encode(s)), 'Byte')
  code.make()
  const N = code.getModuleCount(),
    W = p.tamano,
    u = W / (N + 8),
    H = p.grosor
  const g = meshBuilder(),
    modules = meshBuilder()
  const contour = (z, o) => g.loop(rounded(W - 2 * o, W - 2 * o, min(5, W * 0.08) - o), z)
  const a = contour(0, 0),
    b = contour(H - 0.36, 0),
    c = contour(H, 0.36)
  g.fan(a, 0, 0, 0, true)
  g.strip(a, b)
  g.strip(b, c)
  g.fan(c, 0, 0, H)
  // Adjacent dark modules share vertices and form a single solid. Only
  // diagonal point contacts are chamfered to avoid non-manifold corners.
  const vertices = new Map()
  const dark = (x, y) => x >= 0 && x < N && y >= 0 && y < N && code.isDark(N - 1 - y, x)
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  function pair(x, y) {
    const key = x + ',' + y
    if (!vertices.has(key)) {
      const a = (x - N / 2) * u,
        b = (y - N / 2) * u
      vertices.set(key, [modules.vertex(a, b, H), modules.vertex(a, b, H + p.relieve)])
    }
    return vertices.get(key)
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (!dark(x, y)) continue
      const loop = [],
        walls = []
      const exposed = [!dark(x, y - 1), !dark(x + 1, y), !dark(x, y + 1), !dark(x - 1, y)]
      for (let j = 0; j < 4; j++) {
        const [i, k] = corners[j],
          dx = i * 2 - 1,
          dy = k * 2 - 1
        if (exposed[(j + 3) % 4] && exposed[j] && dark(x + dx, y + dy)) {
          const [px, py] = corners[(j + 3) % 4],
            [nx, ny] = corners[(j + 1) % 4]
          loop.push(
            pair(x + i + (px - i) * 0.045, y + k + (py - k) * 0.045),
            pair(x + i + (nx - i) * 0.045, y + k + (ny - k) * 0.045),
          )
          walls.push(true, true)
        } else {
          loop.push(pair(x + i, y + k))
          walls.push(exposed[j])
        }
      }
      const cx = (x + 0.5 - N / 2) * u,
        cy = (y + 0.5 - N / 2) * u
      modules.fan(
        loop.map((row) => row[0]),
        cx,
        cy,
        H,
        true,
      )
      modules.fan(
        loop.map((row) => row[1]),
        cx,
        cy,
        H + p.relieve,
      )
      loop.forEach(([a, b], j) => {
        if (!walls[j]) return
        const [c, d] = loop[(j + 1) % loop.length]
        modules.face(a, c, d)
        modules.face(a, d, b)
      })
    }
  const result = group(g.finish('Base', p.color), modules.finish('Código QR', p.tinta))
  const light = hex => {
    const {r,g,b} = new THREE.Color(hex)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  result.userData.qr = {
    matrix: list(N, y => list(N, x => code.isDark(y,x) ? '1' : '0').join('')),
    contrast: (light(p.color) + 0.05) / (light(p.tinta) + 0.05),
    module: u,
  }
  result.userData.printNote = `${N} × ${N} módulos de ${mm(u)} mm · margen ${mm(4 * u)} mm`
  return result
}

// A local example is used until a photo is selected. Values are brightness
// from zero (thick, dark) to one (thin, bright) on a backlit panel.
function example(x, y) {
  let l = 0.54 + 0.34 * (1 - y)
  if ((x - 0.66) ** 2 * 1.25 ** 2 + (y - 0.71) ** 2 < 0.16 ** 2) l = 1
  if (y < 0.35 + 0.21 * sin(7 * x) + 0.067 * cos(19 * x)) l = 0.62
  if (y < 0.29 - 0.15 * cos(9 * x) + 0.057 * cos(20 * x)) l = 0.4
  if (y < 0.18 + 0.07 * cos(13 * x)) l = 0.22
  for (const [cx, cy, r] of [
    [0.26, 0.17, 1],
    [0.78, 0.09, 0.6],
  ]) {
    const X = ((x - cx) * 1.25) / r,
      Y = (y - cy) / r
    if (Y < 0) continue
    if (abs(X) < 0.038 && (Y < 0.51 || X * X + (Y - 0.51) ** 2 < 0.038 ** 2)) l = 0.04
    for (const sign of [-1, 1]) {
      const u = sign * X,
        v = Y - (sign > 0 ? 0.19 : 0.27)
      if (u < 0) continue
      if (
        (v < 0 && abs(Math.hypot(u, v) - 0.102) < 0.027) ||
        (v >= 0 &&
          abs(u - 0.102) < 0.027 &&
          (v < 0.1 || (u - 0.102) ** 2 + (v - 0.1) ** 2 < 0.027 ** 2))
      )
        l = 0.04
    }
  }
  return l
}

async function lithophane(p) {
  let photo
  if (p.imagen) {
    photo = new Image()
    photo.src = p.imagen
    try {
      await photo.decode()
    } catch {
      throw new Error('No se pudo leer la foto. Prueba con una imagen JPG o PNG.')
    }
  }
  const ratio = photo ? photo.naturalWidth / photo.naturalHeight : 1.25
  const W = p.tamano * min(1, ratio),
    D = W / ratio
  const nx = max(10, Math.round(p.detalle * min(1, ratio))),
    ny = max(10, Math.round(p.detalle * min(1, 1 / ratio)))
  let intensity = example
  if (photo) {
    const canvas = document.createElement('canvas')
    canvas.width = nx + 1
    canvas.height = ny + 1
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, nx + 1, ny + 1)
    ctx.drawImage(photo, 0, 0, nx + 1, ny + 1)
    const pixels = ctx.getImageData(0, 0, nx + 1, ny + 1).data
    intensity = (x, y) => {
      const k = (Math.round((1 - y) * ny) * (nx + 1) + Math.round(x * nx)) * 4
      return (0.2126 * pixels[k] + 0.7152 * pixels[k + 1] + 0.0722 * pixels[k + 2]) / 255
    }
  }
  const g = meshBuilder()
  const grid = list(ny + 1, (j) =>
    list(nx + 1, (i) => {
      const x = i / nx,
        y = j / ny,
        val = min(1, max(0, (intensity(x, y) - 0.5) * (p.contraste / 100) + 0.5))
      const thick = p.minimo + (p.maximo - p.minimo) * (p.invertir === 'si' ? val : 1 - val)
      return g.vertex(W * (x - 0.5), D * (y - 0.5), thick)
    }),
  )
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = grid[j][i],
        b = grid[j][i + 1],
        c = grid[j + 1][i + 1],
        d = grid[j + 1][i]
      g.face(a, b, c)
      g.face(a, c, d)
    }
  const border = grid[0].slice(0, nx).concat(
    list(ny, (j) => grid[j][nx]),
    list(nx, (i) => grid[ny][nx - i]),
    list(ny, (j) => grid[ny - j][0]),
  )
  const rim = (offset, z) => {
    const w = W / 2 + offset,
      d = D / 2 + offset
    return g.loop(
      list(nx, (i) => [((2 * i) / nx - 1) * w, -d]).concat(
        list(ny, (j) => [w, ((2 * j) / ny - 1) * d]),
        list(nx, (i) => [(1 - (2 * i) / nx) * w, d]),
        list(ny, (j) => [-w, (1 - (2 * j) / ny) * d]),
      ),
      z,
    )
  }
  const foot = rim(p.marco, 0),
    frame = rim(p.marco, p.maximo + 0.6),
    inner = rim(0, p.maximo + 0.6)
  g.fan(foot, 0, 0, 0, true)
  g.strip(foot, frame)
  g.strip(frame, inner)
  g.strip(inner, border)
  const mesh = g.finish('Litofanía', p.color, { flatShading: false })
  // Preview transmitted light using the local thickness; STL geometry stays physical.
  const pos = mesh.geometry.getAttribute('position')
  const shading = new Float32Array(pos.count * 3).fill(1)
  for (const row of grid)
    for (const id of row) {
      const a = 1 - (0.86 * (pos.getZ(id) - p.minimo)) / (p.maximo - p.minimo)
      shading.set([a, a, a], id * 3)
    }
  mesh.geometry.setAttribute('color', new THREE.BufferAttribute(shading, 3))
  mesh.material.vertexColors = true
  const result = group(mesh)
  result.userData.printNote = `Foto ${mm(W)} × ${mm(D)} mm · marco de ${p.marco} mm por lado`
  return result
}

export const shapes = {
  florero: model(
    [
      surfaceField('petalos'),
      range('giro', 'Giro', 95, -150, 150, 5, '°'),
      range('canales', 'Repeticiones', 24, 10, 40, 1, ''),
      range('relieve', 'Relieve máximo', 2.7, 0.4, 2.7, 0.1),
      range('alto', 'Altura', 134, 70, 210),
      range('diametro', 'Diámetro', 86, 50, 140),
      wall(),
      color('#b099ec'),
    ],
    (p) => vessel(p, 'florero'),
  ),
  maceta: model(
    [
      range('diametro', 'Diámetro', 95, 50, 170),
      range('alto', 'Altura', 84, 40, 170),
      range('lados', 'Lados', 10, 6, 18, 1, ''),
      range('filas', 'Filas de facetas', 4, 2, 8, 1, ''),
      choice('drenaje', 'Orificio de drenaje', { si: 'Con orificio', no: 'Sin orificio' }),
      range('desague', 'Diámetro de drenaje · 0 automático', 0, 0, 18, 0.5),
      wall(2.4),
      color('#8cd8b9'),
    ],
    planter,
  ),
  litofania: model(
    [
      { key: 'imagen', type: 'image', label: 'Fotografía', value: '' },
      range('tamano', 'Lado mayor de la foto', 100, 50, 200),
      range('marco', 'Ancho del marco', 3, 1, 8, 0.5),
      range('minimo', 'Espesor mínimo', 0.8, 0.6, 1.4, 0.1),
      range('maximo', 'Espesor máximo', 3.2, 2, 5, 0.2),
      range('detalle', 'Resolución', 140, 80, 260, 20, 'px'),
      range('contraste', 'Contraste de la foto', 100, 25, 200, 5, '%'),
      choice('invertir', 'Tonos', { no: 'Normal', si: 'Invertir' }),
      color('#fff3dd'),
    ],
    lithophane,
  ),
  qr: model(
    [
      {
        key: 'texto',
        label: 'Enlace o texto',
        type: 'text',
        value: 'https://www.gob.mx/',
        maxLength: 120,
      },
      range('tamano', 'Ancho', 70, 50, 140),
      range('grosor', 'Altura de la base', 2, 1.2, 5, 0.2),
      range('relieve', 'Altura del código', 0.8, 0.4, 2, 0.2),
      color('#faf9f3', 'color', 'Base'),
      color('#1c2534', 'tinta', 'Código'),
    ],
    qrPlate,
  ),
  cortador: model(
    [
      choice('forma', 'Figura', {
        estrella: 'Estrella',
        corazon: 'Corazón',
        flor: 'Flor',
        circulo: 'Círculo',
      }),
      range('tamano', 'Diámetro de referencia', 75, 40, 150),
      range('alto', 'Altura', 16, 10, 30),
      range('pared', 'Grosor de pared', 1.6, 1.2, 2.4, 0.2),
      range('filo', 'Grosor del filo', 0.78, 0.4, 1.2, 0.02),
      range('agarre', 'Ancho del agarre', 3.1, 1, 6, 0.1),
      color('#f57294'),
    ],
    cutter,
  ),
  organizador: model(
    [
      range('ancho', 'Ancho', 150, 80, 220),
      range('fondo', 'Fondo', 100, 60, 190),
      range('alto', 'Altura', 45, 15, 125),
      range('columnas', 'Columnas', 3, 1, 5, 1, ''),
      range('filas', 'Filas', 2, 1, 4, 1, ''),
      wall(2.4),
      color('#f38b43'),
    ],
    organizer,
  ),
  lapicero: model(
    [
      range('alto', 'Altura', 103, 60, 165),
      range('diametro', 'Diámetro', 78, 48, 130),
      range('canales', 'Estrías', 14, 8, 36, 1, ''),
      range('giro', 'Giro', -70, -140, 140, 5, '°'),
      wall(),
      color('#63b5e9'),
    ],
    (p) => vessel(p, 'lapicero'),
  ),
  lampara: model(
    [
      range('alto', 'Altura', 128, 70, 200),
      range('diametro', 'Diámetro', 142, 70, 200),
      range('canales', 'Estrías', 36, 12, 48, 1, ''),
      range('giro', 'Giro', 20, -90, 90, 5, '°'),
      wall(1.6),
      color('#ffc36a'),
    ],
    (p) => vessel(p, 'lampara'),
  ),
}

export { meshBuilder, range, model, group, color, rounded, choice }
