import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshStandardMaterial } from 'three'

// Palette indices on the worker start at one. Zero is an unassigned face.
// Group the triangles now, before any scaling, rather than sorting on every edit.
export function geometryFromMeshes({ meshes, palette = [], painted, colorPartial }) {
  const geo = new BufferGeometry()
  const offsets = new Uint32Array(palette.length + 1)
  const count = meshes.reduce((n, mesh) => n + (mesh.ix?.length ?? mesh.pos.length / 3), 0)
  const positions = new Float32Array(3 * count)
  if (palette.length) {
    for (const { colors } of meshes) {
      const first = colors[0]
      for (const id of colors) {
        if (id !== first) geo.userData.facePaint = true
        if (!id) colorPartial = true
        offsets[id] += 3
      }
    }
    let start = 0
    for (let id = 0; id < offsets.length; id++) {
      const vertices = offsets[id]
      if (vertices) geo.addGroup(start, vertices, id)
      offsets[id] = start * 3
      start += vertices
    }
    geo.userData.palette = [null, ...palette]
  }
  for (const { pos, ix, colors } of meshes) {
    const length = ix?.length ?? pos.length / 3
    for (let j = 0; j < length; j += 3) {
      const id = colors?.[j / 3] ?? 0
      let offset = offsets[id]
      for (let k = j; k < j + 3; k++) {
        const at = (ix ? ix[k] : k) * 3
        positions[offset++] = pos[at]
        positions[offset++] = pos[at + 1]
        positions[offset++] = pos[at + 2]
      }
      offsets[id] = offset
    }
  }
  geo.setAttribute('position', new BufferAttribute(positions, 3))
  geo.userData.painted = !!painted || !!palette.length
  geo.userData.colorPartial = !!colorPartial || (!!painted && !palette.length)
  return geo
}

// Binary STL readers expose linear RGB per vertex. Retain uniform face colours
// without creating a material for every shade of an unsupported gradient.
export function fromVertexColors(geo) {
  const attr = geo.attributes.color
  if (!attr) return geo
  const pos = geo.attributes.position.array, ix = geo.index?.array
  const length = ix?.length ?? geo.attributes.position.count
  const palette = [], colors = new Uint8Array(length / 3)
  const ids = new Map()
  const color = new Color()
  const rgb = i => color.fromBufferAttribute(attr, ix ? ix[i] : i).getHex()
  for (let i = 0; i < length; i += 3) {
    const value = rgb(i)
    if (value !== rgb(i+1) || value !== rgb(i+2) || (!ids.has(value) && palette.length >= 64)) {
      geo.userData.painted = true
      geo.userData.colorPartial = true
      geo.deleteAttribute('color')
      geo.hasColors = false
      return geo
    }
    if (!ids.has(value)) ids.set(value, palette.push('#' + color.getHexString().toUpperCase()))
    colors[i / 3] = ids.get(value)
  }
  return geometryFromMeshes({ meshes: [{ pos, ix, colors }], palette, painted: true })
}

export function hasFileColors(geo) {
  return !!(geo?.userData?.palette?.length && geo.groups.length) ||
    !!(geo?.attributes?.color && !geo.userData.colorPartial)
}

// This editor's exporters read one solid colour per Mesh. Geometry groups
// alone would be lost when exporting or preparing the print estimate.
export function modelWithColors(geometry, fallback = '#8766e9') {
  let geo = geometry
  if (geo.attributes.color && !geo.userData.colorPartial) geo = fromVertexColors(geo)
  if (!geo.attributes.normal) geo.computeVertexNormals()
  const group = new Group()
  group.userData.colorPartial = !!geo.userData.colorPartial
  group.userData.facePaint = !!geo.userData.facePaint
  const palette = geo.userData.palette
  const add = (shape, color) => group.add(new Mesh(shape, new MeshStandardMaterial({ color })))
  if (!palette || geo.groups.length < 2) {
    add(geo, palette?.[geo.groups[0]?.materialIndex] || fallback)
  } else {
    for (const { start, count, materialIndex } of geo.groups) {
      const part = new BufferGeometry()
      for (const name of ['position', 'normal']) {
        const values = geo.attributes[name].array.subarray(3 * start, 3 * (start + count))
        part.setAttribute(name, new BufferAttribute(values, 3))
      }
      add(part, palette[materialIndex] || fallback)
    }
  }
  return group
}
