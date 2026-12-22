import { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import { normalizeName } from './cube-marks.js'
import { surfaceDepth, surfaceField } from '../../geometry/ceramic-surface.js'

const range = (key, label, value, min, max, step = 1) => ({
  key,
  label,
  type: 'range',
  value,
  min,
  max,
  step,
  unit: 'mm',
})
const color = (key, label, value) => ({ key, label, type: 'color', value })

function tool(fields, render) {
  return {
    fields,
    build(input = {}, context = {}) {
      const params = {}
      for (const f of fields) {
        const value = input[f.key] ?? f.value
        if (f.type === 'range') {
          if (!Number.isFinite(value) || value < f.min || value > f.max)
            throw Error('Revisa la medida de ' + f.label.toLowerCase() + '.')
        } else if (f.type === 'text') {
          params[f.key] = normalizeName(value).trimEnd()
          continue
        } else if (f.type === 'select') {
          if (!f.options.some((option) => option.value === value))
            throw Error('Elige un patrón válido.')
        } else if (!/^#[a-f0-9]{6}$/i.test(value)) throw Error('Elige un color válido.')
        params[f.key] = value
      }
      return render(params, context)
    },
  }
}

function mesh(name, color, { pos, ix }, flatShading = false) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(pos, 3))
  geometry.setIndex(new BufferAttribute(ix, 1))
  geometry.computeVertexNormals()
  const part = new Mesh(geometry, new MeshStandardMaterial({ color, flatShading, roughness: 0.68 }))
  part.name = name
  return part
}

// Simon Waldherr, openscad-examples/10_vase2.scad, MIT.
// See third-party/licenses/openscad-examples.txt. Interpolate only the radius:
// an open profile with monotone Z avoids loops across the floor and lip.
function catmull(a, b, c, d, t) {
  const u = 3 * b - 3 * c + d - a
  const v = 2 * a - 5 * b + 4 * c - d
  return b + (t * (c - a + t * (v + t * u))) / 2
}

function vase({ alto, diametro, boca, cuello, pared, color, acabado, canales, giro, relieve }) {
  const textured = acabado !== 'liso'
  if (!Number.isInteger(canales)) throw Error('Elige un número entero de repeticiones.')
  const segments = textured ? Math.max(96, canales * 12) : 96
  const samples = textured ? 16 : 12
  const radial = [
    diametro * 0.36,
    diametro * 0.48,
    diametro / 2,
    diametro * 0.41,
    cuello / 2 + (diametro - cuello) * 0.11,
    cuello / 2,
    boca / 2,
  ]
  const n = samples * (radial.length - 1)
  function radius(z) {
    const u = (z / alto) * (radial.length - 1)
    const j = Math.min(radial.length - 2, Math.floor(u))
    const b = radial[j],
      c = radial[j + 1]
    const r = catmull(radial[j - 1] ?? b, b, c, radial[j + 2] ?? c, u - j)
    // Keep diameters literal at local extrema even when the cubic overshoots.
    return Math.max(Math.min(b, c), Math.min(Math.max(b, c), r))
  }
  const pos = [],
    ix = []
  let previous
  function ring(r, z, inset = 0) {
    const start = pos.length / 3
    const level = z / alto
    // Rotate whole sections so narrow ribs never jump between adjacent columns.
    // At the widest band the twist is zero. Leave the lip and foot circular.
    const turn = textured ? ((level - 1 / 3) * giro * Math.PI) / 180 : 0
    const fade = Math.min(1, level * 14, (1 - level) * 14)
    const depth = textured ? Math.min(relieve, (2 * r) / canales, (r - pared) * 0.32) * fade : 0
    for (let i = 0; i < segments; i++) {
      const a = (i * 2 * Math.PI) / segments
      const radius = r - inset - (depth ? depth * surfaceDepth(acabado, a, level, canales) : 0)
      pos.push(radius * Math.cos(a + turn), radius * Math.sin(a + turn), z)
      if (previous !== undefined) {
        const j = (i + 1) % segments
        ix.push(previous + i, previous + j, start + i, previous + j, start + j, start + i)
      }
    }
    previous = start
  }
  function floor(z, down) {
    const center = pos.length / 3
    pos.push(0, 0, z)
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments
      ix.push(center, previous + (down ? j : i), previous + (down ? i : j))
    }
  }
  for (let i = 0; i <= n; i++) {
    const z = (alto * i) / n
    ring(radius(z), z)
    if (i === 0) floor(0, true)
  }
  // A radial inset leaves a continuous shell. Skip samples below the floor.
  for (let i = n; i > 0; i--) {
    const z = (alto * i) / n
    if (z <= pared + 0.001) break
    ring(radius(z), z, pared)
  }
  ring(radius(pared), pared, pared)
  floor(pared, false)
  return new Group().add(
    mesh('Jarrón', color, { pos: Float32Array.from(pos), ix: Uint32Array.from(ix) }),
  )
}

// Node tests load the native ESM wrapper directly. Browsers use a
// disposable worker so changing geometry never blocks the main UI thread.
async function geometry(params, signal) {
  if (typeof window === 'undefined') {
    const engine = 'manifold-3d'
    const localBuilder = './cube.js'
    const { default: Module } = await import(/* @vite-ignore */ engine)
    const { buildCube } = await import(/* @vite-ignore */ localBuilder)
    const M = await Module()
    M.setup()
    return buildCube(M, params)
  }
  const { default: CubeWorker } = await import('./cube-worker.js?worker')
  signal?.throwIfAborted()
  const worker = new CubeWorker()
  let timeout, cancel
  try {
    return await new Promise((resolve, reject) => {
      cancel = () => reject(signal.reason)
      signal?.addEventListener('abort', cancel, { once: true })
      timeout = setTimeout(
        () => reject(Error('Se agotó el tiempo al calcular las bisagras.')),
        30000,
      )
      worker.onerror = () => reject(Error('No pudimos cargar el motor del cubo. Intenta de nuevo.'))
      worker.onmessage = ({ data }) => (data.error ? reject(Error(data.error)) : resolve(data))
      worker.postMessage(params)
    })
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', cancel)
    worker.terminate()
  }
}

// Recoloring an unchanged cube only requires two new materials. Retain one
// calculation and isolate its buffers from edits to a preview or export.
async function infinity({ color, bisagras, ...params }, { cache = {}, signal }) {
  // These settings have no visible effect when every block is occupied or
  // there is no engraving. Avoid another solid boolean job for either case.
  if (/^\S{8}$/.test(params.texto)) params.patron = 'liso'
  if (!params.texto && params.patron === 'liso') params.profundidad = 0.6
  const key = JSON.stringify(params)
  if (cache.cube?.key !== key) {
    const parts = await geometry(params, signal)
    signal?.throwIfAborted()
    cache.cube = { key, parts }
  }
  const { blocks, links } = cache.cube.parts
  const copy = ({ pos, ix }) => ({ pos: pos.slice(), ix: ix.slice() })
  const body = mesh('Bloques', color, copy(blocks), true)
  if (params.texto.trim() || params.patron !== 'liso') {
    // In a straight top view the recessed floors would otherwise receive the
    // same light as the top. Shade the preview without adding a third filament.
    const floor = Math.fround(params.lado - params.profundidad)
    const shading = new Float32Array(blocks.pos.length).fill(1)
    for (let i = 0; i < blocks.pos.length; i += 3) {
      if (blocks.pos[i + 2] === floor) shading.fill(0.18, i, i + 3)
    }
    body.geometry.setAttribute('color', new BufferAttribute(shading, 3))
    body.material.vertexColors = true
  }
  return new Group().add(body, mesh('Bisagras', bisagras, copy(links), true))
}

export const parametric = {
  anfora: tool(
    [
      surfaceField('liso'),
      { ...range('giro', 'Giro', 30, -135, 135, 5), unit: '°' },
      { ...range('canales', 'Repeticiones', 16, 8, 32, 4), unit: '' },
      range('relieve', 'Relieve máximo', 3, 0.4, 3.6, 0.1),
      range('alto', 'Altura', 145, 90, 215),
      range('diametro', 'Diámetro exterior', 88, 65, 120),
      range('cuello', 'Diámetro exterior del cuello', 34, 24, 50),
      range('boca', 'Diámetro exterior de la boca', 48, 26, 65),
      range('pared', 'Pared radial y fondo', 2, 1.2, 4, 0.2),
      color('color', 'Color', '#db7961'),
    ],
    vase,
  ),
  infinito: tool(
    [
      {
        type: 'text',
        key: 'texto',
        label: 'Grabado · hasta 8 letras o números',
        maxLength: 8,
        value: '',
      },
      {
        type: 'select',
        key: 'patron',
        label: 'Bloques sin letra',
        value: 'liso',
        options: [
          { value: 'liso', label: 'Lisos' },
          { value: 'corazon', label: 'Corazones' },
          { value: 'estrella', label: 'Estrellas' },
          { value: 'puntos', label: 'Puntos táctiles' },
        ],
      },
      range('profundidad', 'Profundidad del grabado', 0.6, 0.4, 1.2, 0.2),
      range('lado', 'Lado del bloque', 20, 20, 32, 2),
      range('separacion', 'Separación de bloques', 1, 0.8, 1.6, 0.2),
      range('holgura', 'Holgura de bisagra', 0.4, 0.3, 0.55, 0.05),
      color('color', 'Bloques', '#564ac7'),
      color('bisagras', 'Bisagras', '#fe9a2d'),
    ],
    infinity,
  ),
}
