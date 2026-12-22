import * as THREE from 'three'
import { pocket } from './pocket.js'
import { letteringTools } from './lettering.js'
import Clipper from 'clipper-lib'
import { parse } from 'opentype.js'
import lilita from '../typography/LilitaOne-Regular.ttf?inline'
import pacifico from '../typography/Pacifico-Regular.ttf?inline'
import barlow from '../typography/BarlowCondensed-Bold.ttf?inline'
import poppins from '../typography/Poppins-Bold.ttf?inline'
import righteous from '../typography/Righteous-Regular.ttf?inline'

// Typeface outlines are computed locally. Font notices are in typography/OFL-*.txt.
export const fontFiles = { lilita, pacifico, barlow, poppins, righteous }
const fonts = {}
function getFont(id) {
  if (!fonts[id]) {
    const bytes = atob(fontFiles[id].split(',')[1])
    fonts[id] = parse(Uint8Array.from(bytes, (c) => c.charCodeAt(0)).buffer)
  }
  return fonts[id]
}

// Use integer micrometres for 2D operations, millimetres for the final mesh.
const U = 1000
const point = (x, y) => ({ X: Math.round(x * U), Y: Math.round(y * U) })
const area = Clipper.Clipper.Area
const reversed = (path) => path.slice().reverse()
const bounds = (paths) => Clipper.Clipper.GetBounds(paths)
function merge(paths) {
  const clip = new Clipper.Clipper()
  clip.StrictlySimple = true
  clip.AddPaths(paths, Clipper.PolyType.ptSubject, true)
  const out = []
  const fill = Clipper.PolyFillType.pftNonZero
  clip.Execute(Clipper.ClipType.ctUnion, out, fill, fill)
  return out.filter((r) => r.length >= 3 && Math.abs(area(r)) > 1000)
}
function expand(paths, radius) {
  const offset = new Clipper.ClipperOffset(2, 0.016 * U)
  const out = []
  offset.AddPaths(paths, Clipper.JoinType.jtRound, Clipper.EndType.etClosedPolygon)
  offset.Execute(out, radius * U)
  return merge(Clipper.Clipper.CleanPolygons(out, 4))
}
function circle(x, y, r) {
  const n = Math.max(48, 4 * Math.ceil(4 * Math.sqrt(r)))
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    return point(x + r * Math.cos(a), y + r * Math.sin(a))
  })
}
function rectangle(x, y, width, height, radius) {
  const points = []
  const r = Math.min(radius, width * 0.499, height * 0.499)
  for (let i = 0; i < 4; i++) {
    const cx = x + (i === 0 || i === 3 ? 1 : -1) * (width / 2 - r)
    const cy = y + (i < 2 ? 1 : -1) * (height / 2 - r)
    const n = Math.max(6, Math.ceil(3.7 * Math.sqrt(r)))
    for (let j = 0; j <= n; j++) {
      const a = ((i + j / n) * Math.PI) / 2
      points.push(point(cx + r * Math.cos(a), cy + r * Math.sin(a)))
    }
  }
  return points
}

// A name can contain detached dots, accents, or spaces. The backing must remain
// a single piece. Join nearby islands with a rounded bridge between nearest edges.
function backing(text, border) {
  let shapes = expand(text, border).filter((p) => area(p) > 0)
  for (let pass = 0; pass < 48 && shapes.length > 1; pass++) {
    let d2 = Infinity,
      start,
      end
    for (let i = 1; i < shapes.length; i++) {
      for (const a of shapes[0])
        for (const b of shapes[i]) {
          const sq = (a.X - b.X) ** 2 + (a.Y - b.Y) ** 2
          if (sq < d2) {
            d2 = sq
            start = a
            end = b
          }
        }
    }
    const r = Math.max(1.45, border * 0.78)
    const xy = Clipper.Clipper.MinkowskiSum(circle(0, 0, r), [start, end], false)
    shapes = merge([
      ...shapes,
      ...xy,
      circle(start.X / U, start.Y / U, r),
      circle(end.X / U, end.Y / U, r),
    ]).filter((p) => area(p) > 0)
  }
  // A rolling-ball close softens sharp notches where two letters meet.
  const smooth = expand(expand(shapes, 1.1), -1.1).filter((p) => area(p) > 0)
  return smooth.length === 1 ? smooth : shapes
}

function outline(message, family, width, height, x = 0, y = 0, spacing = 0) {
  const font = getFont(family)
  const text = String(message || '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
  if (!text) throw new Error('Escribe el texto de tu diseño.')
  const missing = [...text].find((c) => !font.charToGlyphIndex(c))
  if (missing) throw new Error('Cambia el carácter «' + missing + '» o elige otra tipografía.')
  // Kerning adjusts glyph pairs such as VA. Keep joined script on the
  // original advances even where serial numbers use extra spacing.
  const commands = font.getPath(text, 0, 0, 100, {
    kerning: true,
    letterSpacing: family === 'pacifico' ? 0 : spacing,
  }).commands
  const curves = []
  let path, prev
  for (const c of commands) {
    if (c.type === 'Z') continue
    if (c.type === 'M') {
      path = []
      curves.push(path)
    }
    if (c.type === 'Q') {
      const bend = Math.hypot(prev.x - 2 * c.x1 + c.x, prev.y - 2 * c.y1 + c.y)
      const count = Math.max(2, Math.ceil(Math.sqrt(bend * 6)))
      for (let i = 1; i < count; i++) {
        const t = i / count,
          u = 1 - t
        path.push(
          point(
            u * u * prev.x + 2 * u * t * c.x1 + t * t * c.x,
            -(u * u * prev.y + 2 * u * t * c.y1 + t * t * c.y),
          ),
        )
      }
    }
    path.push(point(c.x, -c.y))
    prev = c
  }
  const b = bounds(curves)
  const scale = Math.min(width / (b.right - b.left), height / (b.bottom - b.top))
  if (!Number.isFinite(scale)) throw new Error('Escribe un texto visible.')
  const rings = curves.map((r) =>
    r.map(({ X, Y }) =>
      point(x + (X - (b.left + b.right) / 2) * scale, y + (Y - (b.top + b.bottom) / 2) * scale),
    ),
  )
  const clean = merge(Clipper.Clipper.CleanPolygons(rings, 8))
  if (!clean.length) throw new Error('Prueba con un texto más corto.')
  return clean
}

// Triangulate the boundary, including nested counters (A, é, B, etc.) as
// separate islands. A recess flips wall winding by ending below the top face.
function cap(buffer, paths, z, down = false) {
  const faces = paths
    .filter((r) => area(r) > 0)
    .map((r) => ({ r, holes: [], size: area(r) }))
    .sort((a, b) => a.size - b.size)
  for (const h of paths.filter((r) => area(r) < 0)) {
    const parent = faces.find(
      (f) => f.size > -area(h) && Clipper.Clipper.PointInPolygon(h[0], f.r) !== 0,
    )
    if (!parent) throw new Error('Ajusta el tamaño o el borde de la pieza.')
    parent.holes.push(h)
  }
  for (const { r, holes } of faces) {
    const all = r.concat(...holes)
    // Earcut bridges holes horizontally. Several letters often share one
    // baseline, so retry in a rotated frame if it omits a collinear edge.
    // Only indices are used, never the rotated coordinates.
    let tris
    for (const [cos, sin] of [
      [1, 0],
      [0, 1],
      [31, 11],
      [29, -13],
      [-1, 0],
      [0, -1],
    ]) {
      const vectors = (path) =>
        path.map(({ X, Y }) => new THREE.Vector2(cos * X - sin * Y, cos * Y + sin * X))
      tris = THREE.ShapeUtils.triangulateShape(vectors(r), holes.map(vectors))
      if (tris.length === all.length + 2 * holes.length - 2) break
    }
    if (tris.length !== all.length + 2 * holes.length - 2) {
      throw new Error('Prueba con otro tamaño o tipografía para cerrar el modelo.')
    }
    for (const tri of tris) {
      if (down) tri.reverse()
      for (const i of tri) buffer.push(all[i].X / U, all[i].Y / U, z)
    }
  }
}
function sides(buffer, paths, z0, z1) {
  for (const path of paths) {
    let a = path[path.length - 1]
    for (const b of path) {
      const x = a.X / U,
        y = a.Y / U,
        u = b.X / U,
        v = b.Y / U
      buffer.push(x, y, z0, u, v, z0, u, v, z1, x, y, z0, u, v, z1, x, y, z1)
      a = b
    }
  }
}
function part(group, name, color, buffer) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buffer, 3))
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.57 }))
  mesh.name = name
  group.add(mesh)
}
export {solid,rectangle,circle,reversed}
function solid(base, params, text, accents = []) {
  const group = new THREE.Group()
  const top = +params.espesor
  const layers = [{ name: 'Texto', paths: text, color: params.tinta }, ...accents]
  const material = []
  if (params.nfc) {
    const { base: shaped, ring, meta } = pocket(base, params, merge, circle)
    group.userData.nfc = meta
    base = shaped
    const wall = reversed(ring)
    cap(material, meta.valid && !meta.internal ? [...base, wall] : base, 0, true)
    if (meta.valid) {
      if (meta.internal) cap(material, [ring], meta.from)
      sides(material, [wall], meta.from, meta.to)
      cap(material, [ring], meta.to, true)
    }
  } else cap(material, base, 0, true)
  sides(material, base, 0, top)
  cap(material, base.concat(...layers.map((l) => l.paths.map(reversed))), top)
  part(group, 'Base', params.fondo, material)
  for (const { name, paths, color } of layers) {
    const raised = []
    sides(raised, paths, top, top + +params.relieve)
    cap(raised, paths, top + +params.relieve)
    part(group, name, color, raised)
  }
  return group
}

function keychain(p) {
  const text = outline(p.texto, p.fuente, p.anchoMax ?? 155, +p.alto)
  const right = p.aro === 'derecha'
  if (p.simbolo === 'estrella' || p.simbolo === 'corazon') {
    // Keep the ornament opposite the eyelet and join it to the same backing.
    const star = p.simbolo === 'estrella'
    const r = Math.min(12, p.alto * 0.4)
    const box = bounds(text)
    const cx = right ? box.left / U - r - 1.6 : box.right / U + r + 1.6
    const shape = Array.from({ length: star ? 10 : 48 }, (_, i) => {
      if (star) {
        const t = Math.PI * (0.5 + i / 5)
        const d = i % 2 ? r * 0.48 : r
        return point(cx + d * Math.cos(t), d * Math.sin(t))
      }
      const a = i * Math.PI / 24
      const h = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)
      return point(cx - r * Math.sin(a) ** 3, r * (h + 2.5) / 16)
    })
    text.push(area(shape) > 0 ? shape : reversed(shape))
  }
  const base = backing(text, +p.borde)
  if (p.aro === 'ninguno') return solid(base, p, text)
  const radius = +p.orificio / 2
  // Intersect the centreline with the backing so the eyelet meets the text.
  const y = 0
  const box = bounds(base)
  const x = right ? box.right / U + radius + 0.25 : box.left / U - radius - 0.25
  let edge = right ? -Infinity : Infinity
  for (const ring of base) {
    let a = ring[ring.length - 1]
    for (const b of ring) {
      if (a.Y < 0 !== b.Y < 0) {
        const hit = (a.X - (a.Y * (b.X - a.X)) / (b.Y - a.Y)) / U
        edge = right ? Math.max(edge, hit) : Math.min(edge, hit)
      }
      a = b
    }
  }
  const length = Math.abs(edge - x) + 1.6
  const bridge = rectangle(x + (right ? -1 : 1) * length / 2, y, length, radius * 2 + 1.5, 1.2)
  const body = merge([...base, circle(x, y, radius + 2.2), bridge]).filter((r) => area(r) > 0)
  return solid([...body, reversed(circle(x, y, radius))], p, text)
}
function plaque(p) {
  const w = +p.ancho,
    h = w * 0.56,
    minimal = p.plantilla === 'minimal',
    classic = p.plantilla === 'clasica',
    side = p.aro === 'ninguno' ? 0 : p.aro === 'derecha' ? 1 : -1,
    radius = side ? +(p.orificio ?? 4.5) / 2 : 0,
    y = h / 2 - Math.max(5.8, h * 0.15, radius + 2.9)
  const body = [rectangle(0, 0, w, h, minimal ? 6 : 4.4)]
  if (side) {
    body.push(reversed(circle(side * w * 0.364, y, radius)))
    if (!minimal && !classic)
      body.push(reversed(rectangle(-side * w * 0.353, y, w * 0.12, 2.55, 1.25)))
  }
  // Keep a clear band below the eyelet even on a 50 mm plate with a 7 mm hole.
  const region = String(p.estado ?? '').trim().toUpperCase()
  const bottom = -h * (region ? 0.211 : 0.33)
  const top = Math.min(h * (minimal ? 0.29 : 0.181), side ? y - radius - 0.8 : Infinity)
  const serial = outline(
    p.texto.toUpperCase(),
    p.fuente || 'barlow',
    w * 0.845,
    top - bottom,
    0,
    (top + bottom) / 2,
    0.022,
  )
  const state = region ? outline(region, 'barlow', w * 0.42, h * 0.135, 0, -h * 0.335, 0.04) : []
  if (minimal) return solid(body, p, [...state, ...serial])
  const headerY = classic ? Math.min(h * 0.346, h * 0.43 - 3) : h * 0.346
  const country = outline('MÉXICO', 'barlow', w * 0.32, h * 0.14, 0, headerY, 0.06)
  if (classic) {
    const frame = [
      rectangle(0, 0, w - 1.6, h - 1.6, 3.6),
      reversed(rectangle(0, 0, w - 4.4, h - 4.4, 2.2)),
    ]
    return solid(body, p, [...country, ...state, ...serial, ...frame])
  }
  // Two rounded brackets frame the white plate in the colors of the flag.
  const left = []
  const x = 4.4 - w / 2,
    cy = h / 2 - 4.4
  function corner(radius, side, start, end) {
    for (let i = 0; i <= 12; i++) {
      const a = ((start + ((end - start) * i) / 12) * Math.PI) / 2
      left.push(point(x + radius * Math.cos(a), side * cy + radius * Math.sin(a)))
    }
  }
  left.push(point(-w * 0.192, h / 2 - 0.7))
  corner(3.7, 1, 1, 2)
  corner(3.7, -1, 2, 3)
  left.push(point(-w * 0.243, 0.7 - h / 2), point(-w * 0.243, 2.4 - h / 2))
  corner(2, -1, 3, 2)
  corner(2, 1, 2, 1)
  left.push(point(-w * 0.192, h / 2 - 2.4))
  const right = reversed(left.map(({ X, Y }) => ({ X: -X, Y })))
  return solid(
    body,
    p,
    [...country, ...state, ...serial],
    [
      { name: 'Verde', color: '#009b68', paths: [left] },
      { name: 'Rojo', color: '#e72b42', paths: [right] },
    ],
  )
}
function nameStand(p) {
  const text = outline(p.texto, p.fuente, +p.ancho, p.altoMax ?? 55)
  const base = backing(text, +p.borde)
  const b = bounds(base)
  const foot = rectangle(
    (b.left + b.right) / 2 / U,
    b.top / U - 1.95,
    (b.right - b.left) / U + 6,
    7,
    1.4,
  )
  return solid(
    merge([...base, foot]).filter((r) => area(r) > 0),
    p,
    text,
  )
}
function ellipse(x, y, rx, ry, angle = 0) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const n = rx > 5 ? 144 : 32
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    const u = rx * Math.cos(a),
      v = ry * Math.sin(a)
    return point(x + cos * u - sin * v, y + sin * u + cos * v)
  })
}
function paw(w, y) {
  const marks = [ellipse(0, y, w * 0.046, w * 0.045)]
  for (const s of [-1, 1]) {
    marks.push(
      ellipse(s * w * 0.034, y - w * 0.019, w * 0.032, w * 0.03),
      ellipse(s * w * 0.028, y + w * 0.084, w * 0.022, w * 0.031, s * 0.15),
      ellipse(s * w * 0.082, y + w * 0.046, w * 0.021, w * 0.029, -s * 0.46),
    )
  }
  return merge(marks)
}
function pet(p) {
  const w = +p.ancho
  const round = p.forma === 'redonda',
    oval = p.forma === 'ovalada'
  const h = round ? w : w * (oval ? 0.68 : 0.42)
  const eye = h / 2 + 1.8
  const base = [circle(0, eye, 4.5)]
  const phone = String(p.telefono || '').trim()
  const text = []
  if (round || oval) {
    base.push(ellipse(0, 0, w / 2, h / 2))
    const x = w / 2 - 1.65,
      y = h / 2 - 1.65
    text.push(ellipse(0, 0, x, y), reversed(ellipse(0, 0, x - 0.9, y - 0.9)))
    if (round) {
      text.push(...paw(w, w * (phone ? 0.24 : 0.21)))
      text.push(...outline(p.texto, p.fuente, w * 0.79, w * 0.245, 0, phone ? 0 : -w * 0.045))
      if (phone) text.push(...outline(phone, 'barlow', w * 0.66, w * 0.091, 0, -w * 0.195, 0.032))
    } else {
      text.push(
        ...outline(p.texto, p.fuente, w * 0.71, h * (phone ? 0.26 : 0.37), 0, phone ? h * 0.08 : 0),
      )
      if (phone) text.push(...outline(phone, 'barlow', w * 0.656, h * 0.13, 0, -h * 0.165, 0.032))
    }
  } else {
    const r = w * 0.153
    base.push(rectangle(0, 0, w * 0.735, h, 2))
    for (const x of [-1, 1])
      for (const y of [-1, 1]) base.push(circle(x * (w / 2 - r), y * w * 0.124, r))
    text.push(
      ...outline(p.texto, p.fuente, w * 0.81, h * (phone ? 0.48 : 0.69), 0, phone ? h * 0.166 : 0),
    )
    if (phone) text.push(...outline(phone, 'barlow', w * 0.72, h * 0.229, 0, -h * 0.255, 0.032))
  }
  return solid([...merge(base), reversed(circle(0, eye, (p.orificio ?? 4) / 2))], p, text)
}
function spark(x, y, size) {
  const points = []
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      radius = i % 2 ? size * 0.4 : size
    points.push(point(x + radius * Math.cos(a), y + radius * Math.sin(a)))
  }
  return points
}
function bookmark(p) {
  const w = +p.largo,
    h = +p.alto
  const base = [rectangle(0, 0, w, h, 5), reversed(circle(-w / 2 + 6.5, 0, (p.orificio ?? 5) / 2))]
  const second = p.segunda?.trim()
  const text = second
    ? [
        ...outline(p.texto, p.fuente, w - 54, h * 0.36, -4, h * 0.164),
        ...outline(second, 'barlow', w - 54, h * 0.215, -4, -h * 0.192, 0.024),
      ]
    : outline(p.texto, p.fuente, w - 54, h * 0.665, -4, 0)
  const moon = []
  const r = Math.min(h * 0.235, 8)
  for (let i = 0; i <= 56; i++) {
    const a = -2.32 + (4.64 * i) / 56
    moon.push(point(w / 2 - 12 + r * Math.cos(a - 0.6), r * Math.sin(a - 0.6)))
  }
  for (let i = 1; i < 24; i++) {
    const a = (Math.PI - 2.32) * (1 - i / 12)
    moon.push(
      point(
        w / 2 - 12 + r * (Math.cos(a - 0.6) + 2 * Math.cos(2.32) * Math.cos(0.6)),
        r * (Math.sin(a - 0.6) - 2 * Math.cos(2.32) * Math.sin(0.6)),
      ),
    )
  }
  text.push(moon, spark(w / 2 - 24, 0, 3.5), spark(-w / 2 + 16, 3.8, 4), spark(-w / 2 + 13, -3.8, 2.7))
  return solid(base, p, text)
}
function coaster(p) {
  const r = +p.diametro / 2
  const second = p.segunda?.trim()
  const text = second
    ? [
        ...outline(p.texto, p.fuente, r * 1.5, r * 0.36, 0, r * 0.14),
        ...outline(second, 'barlow', r * 1.3, r * 0.21, 0, -r * 0.21, 0.024),
      ]
    : outline(p.texto, p.fuente, r * 1.5, r * 0.591)
  const motif = [circle(0, 0, r - 3), reversed(circle(0, 0, r - 4.3))]
  for (const s of [-1, 1]) {
    motif.push(spark(0, s * r * 0.591, r * 0.147))
    for (const t of [-1, 1]) motif.push(spark(t * r * 0.246, s * r * 0.524, r * 0.071))
  }
  return solid([circle(0, 0, r)], { ...p, relieve: -p.relieve }, [...text, ...motif])
}

const input = (key, label, value, maxLength) => ({ key, label, type: 'text', value, maxLength })
const measure = (key, label, value, min, max, step = 1) => ({
  key,
  label,
  type: 'range',
  value,
  min,
  max,
  step,
  unit: 'mm',
})
const name = (value, max = 14) => input('texto', 'Nombre', value, max)
const style = (value = 'lilita') => ({
  key: 'fuente',
  label: 'Tipografía',
  type: 'select',
  value,
  options: [
    { value: 'poppins', label: 'Poppins Bold' },
    { value: 'righteous', label: 'Righteous' },
    { value: 'lilita', label: 'Lilita One' },
    { value: 'pacifico', label: 'Pacifico' },
    { value: 'barlow', label: 'Barlow Condensed' },
  ],
})
const border = measure('borde', 'Borde', 2.6, 1.5, 5, 0.1)
const body = measure('espesor', 'Grosor de base', 3, 1.6, 6, 0.2)
const relief = measure('relieve', 'Relieve', 1.4, 0.4, 3, 0.2)
const colors = (ink, bg) => [
  { key: 'tinta', label: 'Texto', type: 'color', value: ink },
  { key: 'fondo', label: 'Base', type: 'color', value: bg },
]
export const textModels = {
  ...letteringTools({
    point, circle, rectangle, spark, merge, expand, reversed, outline, solid,
    input, measure, style, body, relief, colors,
  }),
  nombre: {
    build: keychain,
    fields: [
      name('Sofía'),
      style('pacifico'),
      {
        key: 'simbolo', label: 'Símbolo', type: 'select', value: 'ninguno',
        options: [
          { value: 'ninguno', label: 'Sin símbolo' },
          { value: 'estrella', label: 'Estrella' },
          { value: 'corazon', label: 'Corazón' },
        ],
      },
      measure('alto', 'Altura máxima del nombre', 24, 10, 38),
      measure('anchoMax', 'Ancho máximo del nombre', 155, 45, 180, 5),
      border,
      {
        key: 'aro', label: 'Argolla', type: 'select', value: 'izquierda',
        options: [
          { value: 'izquierda', label: 'Izquierda' },
          { value: 'derecha', label: 'Derecha' },
          { value: 'ninguno', label: 'Sin argolla' },
        ],
      },
      measure('orificio', 'Diámetro del orificio', 4.5, 3, 7, 0.5),
      body,
      relief,
      ...colors('#ff3e91', '#fffaf5'),
    ],
  },
  placa: {
    build: plaque,
    fields: [
      {
        key: 'plantilla',
        label: 'Plantilla',
        type: 'select',
        value: 'mexico',
        options: [
          { value: 'mexico', label: 'México' },
          { value: 'clasica', label: 'Clásica' },
          { value: 'minimal', label: 'Minimalista' },
        ],
      },
      input('texto', 'Número de placa', 'MX-2026', 11),
      input('estado', 'Estado opcional', 'CDMX', 15),
      style('barlow'),
      measure('ancho', 'Ancho de placa', 70, 50, 120),
      {
        key: 'aro',
        label: 'Posición del orificio',
        type: 'select',
        value: 'izquierda',
        options: [
          { value: 'izquierda', label: 'Izquierda' },
          { value: 'derecha', label: 'Derecha' },
          { value: 'ninguno', label: 'Sin orificio' },
        ],
      },
      measure('orificio', 'Diámetro del orificio', 4.5, 3, 7, 0.5),
      { ...body, value: 2.4 },
      { ...relief, value: 0.8 },
      ...colors('#162943', '#fffef5'),
    ],
  },
  letrero: {
    build: nameStand,
    fields: [
      name('Mateo'),
      style('pacifico'),
      measure('ancho', 'Ancho máximo del texto', 135, 60, 205, 5),
      measure('altoMax', 'Altura máxima del texto', 55, 20, 70, 5),
      { ...border, value: 1.6 },
      measure('espesor', 'Fondo del soporte', 15, 9, 26),
      { ...relief, value: 2.6 },
      ...colors('#009a94', '#fffaf5'),
    ],
  },
  mascota: {
    build: pet,
    fields: [
      name('Toby', 14),
      input('telefono', 'Teléfono opcional', '', 18),
      {
        key: 'forma',
        label: 'Forma',
        type: 'select',
        value: 'hueso',
        options: [
          { value: 'hueso', label: 'Hueso' },
          { value: 'redonda', label: 'Redonda con huella' },
          { value: 'ovalada', label: 'Ovalada' },
        ],
      },
      style('poppins'),
      measure('ancho', 'Ancho de placa', 54, 40, 80),
      measure('orificio', 'Diámetro del orificio', 4, 3, 5, 0.5),
      body,
      relief,
      ...colors('#fffaf5', '#ed1764'),
    ],
  },
  separador: {
    build: bookmark,
    fields: [
      name('Luna', 22),
      input('segunda', 'Dedicatoria opcional', '', 22),
      style('pacifico'),
      measure('largo', 'Largo', 145, 100, 195, 5),
      measure('alto', 'Ancho', 32, 25, 40),
      measure('orificio', 'Diámetro del orificio', 5, 3, 6, 0.5),
      measure('espesor', 'Grosor de base', 1.2, 0.6, 2.4, 0.2),
      measure('relieve', 'Relieve', 0.6, 0.2, 1.4, 0.2),
      ...colors('#fff6dd', '#8653ca'),
    ],
  },
  vaso: {
    build: coaster,
    fields: [
      name('Ana'),
      input('segunda', 'Segunda línea opcional', '', 18),
      style('pacifico'),
      measure('diametro', 'Diámetro', 96, 76, 130, 2),
      measure('espesor', 'Grosor', 4, 2.4, 8, 0.2),
      measure('relieve', 'Profundidad de grabado', 0.8, 0.4, 1.8, 0.2),
      ...colors('#fffaf5', '#066de3'),
    ],
  },
}
