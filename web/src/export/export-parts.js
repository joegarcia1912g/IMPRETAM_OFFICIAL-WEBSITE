import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three'
import { hasFaceMaterials } from './export-colors.js'

// The editor shares an edge loop between the base and a raised layer. Restoring
// the two mating faces makes each a closed printable part for multicolour jobs.
// Inset lettering instead forms a recess, so it stays attached to its base.
function relief(meshes) {
  const base = meshes[0].geometry.attributes.position
  let seam = -Infinity
  for (let j = 0; j < base.count; j++) seam = Math.max(seam, base.getZ(j))
  const caps = [[]]
  for (const item of meshes.slice(1)) {
    const p = item.geometry.attributes.position
    const back = []
    for (let j = 0; j < p.count; j += 3) {
      const level = p.getZ(j)
      if (level <= seam || p.getZ(j + 1) !== level || p.getZ(j + 2) !== level) continue
      for (const k of [j, j + 1, j + 2]) caps[0].push(p.getX(k), p.getY(k), seam)
      for (const k of [j + 2, j + 1, j]) back.push(p.getX(k), p.getY(k), seam)
    }
    if (!back.length) return null
    caps.push(back)
  }
  return meshes.map((item, i) => {
    const v = item.geometry.attributes.position.array
    const total = new Float32Array(v.length + caps[i].length)
    total.set(v)
    total.set(caps[i], v.length)
    const geo = new BufferGeometry().setAttribute('position', new BufferAttribute(total, 3))
    return copyWithGeometry(item, geo)
  })
}
function copyWithGeometry(item, geometry) {
  const copy = new Mesh(geometry, item.material)
  copy.matrixAutoUpdate = false
  copy.matrix.copy(item.matrixWorld)
  copy.name = item.name
  copy.updateMatrixWorld(true)
  return copy
}

// A loaded STL can contain several independent shells in a single mesh.
// Weld exactly equal vertices to find connected components. Do not turn
// negative (inner) shells of sealed cavities into separate positive parts.
function separateUploaded(mesh) {
  const geo = mesh.geometry,
    pos = geo.attributes.position
  const count = geo.index?.count ?? pos.count
  const id = (k) => (geo.index ? geo.index.getX(k) : k)
  const nodes = new Map(),
    parent = new Uint32Array(pos.count)
  function root(k) {
    while (k !== parent[k]) {
      parent[k] = parent[parent[k]]
      k = parent[k]
    }
    return k
  }
  for (let i = 0; i < pos.count; i++) {
    const key = pos.getX(i) + ',' + pos.getY(i) + ',' + pos.getZ(i)
    if (!nodes.has(key)) nodes.set(key, i)
    parent[i] = nodes.get(key)
  }
  for (let k = 0; k < count; k += 3) {
    const a = root(id(k))
    parent[root(id(k + 1))] = a
    parent[root(id(k + 2))] = a
  }
  nodes.clear()
  const map = new Map(),
    u = new Vector3(),
    v = new Vector3(),
    w = new Vector3()
  for (let k = 0; k < count; k += 3) {
    const a = id(k),
      b = id(k + 1),
      c = id(k + 2),
      j = root(a)
    if (!map.has(j)) map.set(j, { volume: 0, triangles: [] })
    if (map.size > 400) return [mesh]
    const part = map.get(j)
    u.fromBufferAttribute(pos, a)
    v.fromBufferAttribute(pos, b)
    w.fromBufferAttribute(pos, c)
    part.volume += u.dot(v.cross(w))
    part.triangles.push(a, b, c)
  }
  const parts = [...map.values()]
  if (parts.length < 2 || parts.some((p) => !(p.volume > 0))) return [mesh]
  return parts.map(({ triangles }) => {
    const arr = new Float32Array(triangles.length * 3)
    triangles.forEach((n, i) => u.fromBufferAttribute(pos, n).toArray(arr, i * 3))
    return copyWithGeometry(
      mesh,
      new BufferGeometry().setAttribute('position', new BufferAttribute(arr, 3)),
    )
  })
}
export function modelParts(model, { splitUploads = true } = {}) {
  model.updateMatrixWorld(true)
  let meshes = []
  model.traverse((m) => {
    if (m.isMesh) meshes.push(m)
  })
  if (!meshes.length) throw Error('Modelo vacío')
  // Painted regions are open patches on the same solid, not separate parts.
  // Splitting an uploaded STL here would also discard its facet colors.
  if (model.userData?.facePaint || (meshes.length === 1 && hasFaceMaterials(meshes[0])))
    return [{ name: model.name || 'Modelo a color', meshes, model }]
  if (meshes[0].name === 'Base' && meshes[1]?.name === 'Texto') {
    const layers = relief(meshes)
    if (!layers) return [{ name: 'Grabado', meshes, model }]
    if (model.userData?.palette) layers[1].name = 'Tono 1'
    meshes = layers
  } else if (
    splitUploads &&
    meshes.length === 1 &&
    !meshes[0].name &&
    !meshes[0].geometry.index &&
    meshes[0].matrixAutoUpdate
  ) {
    meshes = separateUploaded(meshes[0])
  }
  return meshes.map((mesh, n) => ({
    name: mesh.name || 'Pieza ' + (n + 1),
    model: mesh,
    meshes: [mesh],
  }))
}
