import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { read3MF } from './import-3mf.js'
import { readOBJ } from './import-obj.js'

function readSTL(buffer, makeSolid) {
  const count = new DataView(buffer).getUint32(80, true)
  const size = 84 + count * 50
  const ascii =
    size !== buffer.byteLength && /^\s*solid/i.test(new TextDecoder().decode(buffer.slice(0, 120)))
  if (size > buffer.byteLength && !ascii)
    throw Error('El STL está incompleto. Exporta de nuevo el modelo.')
  const tooLarge = 'Simplifica la malla a menos de 300 000 triángulos para procesarla aquí.'
  if (!ascii && count > 300000) throw Error(tooLarge)
  let geo
  try {
    // Binary exports sometimes have trailing padding or a header starting with "solid".
    geo = new STLLoader().parse(!ascii && size < buffer.byteLength ? buffer.slice(0, size) : buffer)
  } catch {
    throw Error('No se pudo leer el archivo STL.')
  }
  const pos = geo.attributes.position
  if (
    !pos ||
    pos.count < 12 ||
    pos.count % 3 ||
    pos.array.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e7)
  )
    throw Error('No encontramos una malla de triángulos válida.')
  if (pos.count > 900000) throw Error(tooLarge)
  return [
    makeSolid(
      pos.array,
      Uint32Array.from({ length: pos.count }, (_, i) => i),
    ),
  ]
}
function reverse(faces) {
  const swapped = faces.slice()
  for (let j = 0; j < swapped.length; j += 3) {
    swapped[j] = faces[j + 1]
    swapped[j + 1] = faces[j]
  }
  return swapped
}
function split(M, body, colors = false) {
  const shells = body.decompose()
  if (shells.length > 400)
    throw Error('El archivo incluye demasiadas piezas. Exporta solo las que quieres modificar.')
  if (shells.length === 1) return shells
  const outside = shells.filter((x) => x.volume() > 0).sort((a, b) => a.volume() - b.volume())
  for (const hole of shells.filter((x) => x.volume() < 0)) {
    // A fully enclosed cavity is part of its surrounding body, not another object.
    const inner = hole.boundingBox()
    const index = outside.findIndex((s) => {
      const box = s.boundingBox()
      return inner.min.every((x, i) => x >= box.min[i] && inner.max[i] <= box.max[i])
    })
    if (index >= 0) outside[index] = M.Manifold.compose([outside[index], hole])
    else {
      const surface = hole.getMesh()
      outside.push(
        new M.Manifold(
          new M.Mesh({
            numProp: 3,
            vertProperties: surface.vertProperties,
            triVerts: reverse(surface.triVerts),
            faceID: colors ? surface.faceID : undefined,
          }),
        ),
      )
    }
  }
  return outside
}
export function loadBodies(M, buffer, filename = '', item = -1, info = {}, colors = false) {
  if (!buffer || buffer.byteLength < 4 || buffer.byteLength > 24000000)
    throw Error('Carga un archivo STL, 3MF u OBJ de hasta 24 MB.')
  const build = (vertices, faces, faceID) => {
    const mesh = new M.Mesh({ numProp: 3, vertProperties: vertices, triVerts: faces, faceID })
    mesh.merge()
    return new M.Manifold(mesh)
  }
  const makeSolid = (vertices, faces, faceID) => {
    try {
      let body = build(vertices, faces, faceID)
      if (body.volume() < 0) body = build(vertices, reverse(faces), faceID)
      if (body.status() !== 'NoError' || body.isEmpty()) throw Error()
      return body
    } catch {
      throw Error(
        'La malla debe estar cerrada, sin agujeros ni caras duplicadas. Repárala en tu laminador y vuelve a cargarla.',
      )
    }
  }
  const isZip = new DataView(buffer).getUint32(0, true) === 0x04034b50
  const isOBJ =
    /\.obj$/i.test(filename) ||
    (!filename && !isZip && /^\s*v\s+[-+.\d]/m.test(new TextDecoder().decode(buffer.slice(0, 4096))))
  if (!isZip && !isOBJ && buffer.byteLength < 84)
    throw Error('El STL está incompleto. Exporta de nuevo el modelo.')
  const objects = (isZip ? read3MF : isOBJ ? readOBJ : readSTL)(buffer, makeSolid, item, info, colors)
  const keepParts = colors && info.palette?.length
  const chunks = []
  for (const obj of objects) {
    chunks.push(...split(M, obj, keepParts))
    if (chunks.length > 400)
      throw Error('El archivo incluye demasiadas piezas. Exporta solo las que quieres modificar.')
  }
  // Weld overlapping submodels. Manifold retains the material face IDs on
  // the exterior, so colour boundaries survive without duplicate inner faces.
  const parts = chunks.length > 1 ? split(M, M.Manifold.union(chunks), keepParts) : chunks
  if (!parts.length || parts.some((x) => x.status() !== 'NoError' || x.isEmpty() || x.volume() <= 0))
    throw Error('La malla no forma un volumen cerrado. Repara el archivo antes de cargarlo.')
  return parts.sort((a, b) => b.volume() - a.volume())
}
export function boundsFor(parts) {
  const bounds = parts.map((x) => x.boundingBox())
  return {
    min: [0, 1, 2].map((j) => Math.min(...bounds.map((b) => b.min[j]))),
    max: [0, 1, 2].map((j) => Math.max(...bounds.map((b) => b.max[j]))),
  }
}
export function dimensions(body) {
  const { min, max } = body.boundingBox()
  return max.map((n, j) => +(n - min[j]).toFixed(2))
}
