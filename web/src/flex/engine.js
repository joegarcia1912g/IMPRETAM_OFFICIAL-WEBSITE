import { sample } from './samples.js'
import { joints } from './joints.js'
import { buddy, coil, twist } from './extras.js'
import { loadBodies, boundsFor, dimensions } from './import-model.js'

function orient(b, p, { min, max } = b.boundingBox()) {
  const dims = max.map((a, j) => a - min[j])
  const long = p.axis === 'auto' ? dims.indexOf(Math.max(...dims)) : 'xyz'.indexOf(p.axis)
  if (p.mode === 'joints') {
    if (long === 1) b = b.rotate([0, 0, -90])
    if (long === 2) b = b.rotate([0, 90, 0])
    if (p.flip) b = b.rotate([0, 0, 180])
  } else if (p.mode !== 'buddy') {
    if (long === 0) b = b.rotate([0, -90, 0])
    if (long === 1) b = b.rotate([90, 0, 0])
    if (p.flip) b = b.rotate([180, 0, 0])
  }
  return b
}
function center(b, { min, max } = b.boundingBox()) {
  return b.translate(-(max[0] + min[0]) / 2, -(max[1] + min[1]) / 2, -min[2])
}
export function generate(M, p, file) {
  const info = {}
  const imported = file ? loadBodies(M, file, p.filename, p.buildItem, info, p.raw && p.previewColors) : []
  const bodies = imported.length || 1,
    bodySizes = imported.map(dimensions)
  const all = bodies > 1 && (p.body === undefined || p.body === -1)
  if (all && !p.raw) throw Error('Hay varios cuerpos. Elige una pieza para colocar las uniones.')
  if (file && !all && bodies > 1 && !imported[p.body])
    throw Error('Selecciona otra pieza para continuar.')
  const selection = all ? imported : [file ? imported[bodies === 1 ? 0 : p.body] : sample(M, p.sample)]
  const frame = boundsFor(selection)
  const oriented = selection.map((obj) => (file ? orient(obj, p, frame) : obj).scale(p.scale / 100))
  const world = boundsFor(oriented)
  const centered = oriented.map((obj) => center(obj, world))
  let base = centered[0]
  const bounds = boundsFor(centered)
  if (Math.max(...bounds.max) > 1300)
    throw Error('Reduce la escala del modelo. Las medidas se interpretan en milímetros.')
  if (!all && p.trim > 0) base = center(base.trimByPlane([0, 0, 1], (bounds.max[2] * p.trim) / 100))
  let result
  const positions = p.positions.slice()
  const actual = all ? bounds : base.boundingBox()
  if (p.raw)
    result = {
      parts: all ? centered : [base],
      warnings: all ? ['Elige una de las ' + bodies + ' piezas para modificarla.'] : [],
    }
  else if (p.mode === 'joints') {
    const adjustments = new Map()
    let last
    for (let attempt = 0; attempt < 11; attempt++) {
      try {
        result = joints(M, base, { ...p, positions })
        break
      } catch (e) {
        last = e
        const j = Number(e.message?.match(/Unión (\d+)/)?.[1]) - 1
        if (
          !p.auto ||
          p.jointEdits?.some((v) => v && (v.y != null || v.angle != null || v.radius != null)) ||
          !Number.isInteger(j)
        )
          throw e
        const next = adjustments.get(j) || 0
        const deltas = [0.012, -0.012, 0.025, -0.025, 0.04, -0.04, 0.055, -0.055]
        if (next >= deltas.length) break
        const val = p.positions[j] + deltas[next]
        adjustments.set(j, next + 1)
        if (val > (positions[j - 1] ?? 0) + 0.065 && val < (positions[j + 1] ?? 1) - 0.065)
          positions[j] = val
      }
    }
    if (!result) throw last
    if (adjustments.size)
      result.warnings.unshift(
        'Se desplazaron uniones para ajustarlas al contorno. Revisa sus nuevas posiciones.',
      )
  } else result = { spring: coil, twist, buddy }[p.mode](M, base, p)
  const { parts, warnings, ...other } = result
  let gap = Infinity
  for (let j = 0; j < parts.length; j++) {
    const a = parts[j]
    if (a.isEmpty() || a.status() !== 'NoError' || a.volume() < (p.raw ? 0 : 0.01))
      throw Error('El sólido generado no es válido. Revisa las medidas.')
    for (let k = 0; !p.raw && k < j; k++) {
      const b = parts[k]
      gap = Math.min(gap, a.minGap(b, 1.5))
      if (gap < 0.01)
        throw Error(
          p.mode === 'buddy'
            ? 'Las piernas se tocan entre sí o con el cuerpo. Separa los anclajes o gira las piernas hacia afuera.'
            : 'Hay piezas que se tocan. Revisa los cortes, cambia el tamaño o reduce las uniones.',
        )
    }
  }
  if (gap < 0.275) warnings.push('La separación mínima es pequeña. Prueba con más holgura.')
  if (!p.raw && parts.some((b) => b.boundingBox().min[2] > 0.06))
    warnings.push('Alguna pieza queda elevada. Revisa el apoyo antes de imprimir.')
  const meshes = parts.map((a) => {
    // Rebuild at the same 32-bit precision that the STL writer will use.
    const m =
      p.raw && file ? a.getMesh() : new M.Manifold(a.simplify(0.001).getMesh()).simplify(0.001).getMesh()
    const mesh = { pos: m.vertProperties.slice(), ix: m.triVerts.slice() }
    if (info.palette?.length) mesh.colors = Uint8Array.from(m.faceID)
    return mesh
  })
  return { ...info, meshes, warnings, positions, gap, actual, bodies, bodySizes, ...other }
}
