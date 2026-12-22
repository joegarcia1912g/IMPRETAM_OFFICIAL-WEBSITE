import { BufferAttribute, BufferGeometry, Mesh } from 'three'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { analyzeSTL } from '../shared/print-rate.js'

async function loadKernel() {
  const { default: Module } = await import('manifold-3d')
  if (typeof self === 'undefined') return Module()
  const { default: url } = await import('manifold-3d/manifold.wasm?url')
  const wasmBinary = new Uint8Array(await (await fetch(url)).arrayBuffer())
  // Inline workers have a blob: URL, which cannot resolve relative files.
  return Module({ wasmBinary, locateFile: () => url })
}

function binary({ vertProperties, triVerts }) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(vertProperties, 3))
  geometry.setIndex(new BufferAttribute(triVerts, 1))
  const stl = new STLExporter().parse(new Mesh(geometry), { binary: true })
  analyzeSTL(stl)
  return stl
}

// A flat two-color print can still have coincident vertical edges after
// union. Require an actual extrusion before closing float32 seams in XY.
function flatUnion(body, mesh, cleanup) {
  const { min, max } = body.boundingBox()
  const height = max[2] - min[2]
  const volume = body.volume()
  for (let i = 2; i < mesh.vertProperties.length; i += 3) {
    const z = mesh.vertProperties[i]
    if (z !== min[2] && z !== max[2]) return
  }
  const outline = body.project()
  cleanup.push(outline)
  if (Math.abs(outline.area() * height - volume) > volume * 1e-8) return
  const epsilon = 0.00001
  const outer = outline.offset(epsilon, 'Miter')
  const closed = outer.offset(-epsilon, 'Miter')
  const extrusion = closed.extrude(height)
  const joined = extrusion.translate([0, 0, min[2]])
  cleanup.push(outer, closed, extrusion, joined)
  if (
    joined.status() !== 'NoError' ||
    joined.numTri() > 600000 ||
    Math.abs(joined.volume() - volume) > volume * 1e-8
  )
    return
  const box = joined.boundingBox()
  if (
    min.some(
      (v, i) => Math.abs(v - box.min[i]) > epsilon || Math.abs(max[i] - box.max[i]) > epsilon,
    )
  )
    return
  return binary(joined.getMesh())
}

// Weld only independently closed volumes. An open or otherwise invalid
// part must keep its original diagnostic when inspected as an assembly.
export async function unionContacts(data, placements) {
  const parts = []
  let pos = 84
  for (const { faces } of placements) {
    const size = faces * 50
    const part = new Uint8Array(84 + size)
    part.set(new Uint8Array(data, pos, size), 84)
    const view = new DataView(part.buffer)
    view.setUint32(80, faces, true)
    analyzeSTL(view)
    parts.push(view)
    pos += size
  }
  const M = await loadKernel()
  M.setup()
  const bodies = []
  try {
    for (const part of parts) {
      const count = part.getUint32(80, true)
      const vertProperties = new Float32Array(count * 9)
      const triVerts = Uint32Array.from({ length: count * 3 }, (_, i) => i)
      for (let f = 0; f < count; f++)
        for (let n = 0; n < 9; n++)
          vertProperties[f * 9 + n] = part.getFloat32(96 + f * 50 + n * 4, true)
      const mesh = new M.Mesh({ numProp: 3, vertProperties, triVerts })
      mesh.merge()
      const solid = new M.Manifold(mesh)
      bodies.push(solid)
      if (solid.status() !== 'NoError' || !(solid.volume() > 0)) return data
    }
    const combined = M.Manifold.union(bodies)
    bodies.push(combined)
    if (combined.status() !== 'NoError' || combined.isEmpty() || combined.numTri() > 600000)
      return data
    const mesh = combined.getMesh()
    try {
      return binary(mesh)
    } catch {
      return flatUnion(combined, mesh, bodies) ?? data
    }
  } finally {
    for (const solid of bodies) solid.delete()
  }
}
