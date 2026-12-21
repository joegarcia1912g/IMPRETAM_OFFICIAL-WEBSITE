import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

export const palette = {
  vaso: ['#10b5a1', '#ffab24'],
  dado: ['#2dbbaa', '#ffad2e'],
  limon: ['#98cb41', '#ffb317'],
  manzana: ['#ff5265', '#ffac4c'],
  dragon: ['#20bca4', '#088a86'],
  ajolote: ['#ff8fb1', '#f76096'],
  tiburon: ['#4f9fe9', '#476dc9'],
  capsula: ['#23c6ac', '#0e8e8b'],
}
export function makeModel(data, p) {
  const obj = new T.Group()
  data.meshes.forEach(({ pos, ix }, j) => {
    let geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    geo.setIndex(new T.BufferAttribute(ix, 1))
    if (ix.length < 95000) geo = toCreasedNormals(geo, 0.68)
    else geo.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({
      roughness: 0.64,
      metalness: 0.04,
      flatShading: ix.length >= 95000,
    })
    if (!p.filename && p.mode === 'joints' && p.sample !== 'capsula' && j === 0) {
      // Tonal details in the preview. The exported solid still has one material per segment.
      const pts = geo.attributes.position,
        b = new T.Box3().setFromBufferAttribute(pts),
        colors = new Float32Array(pts.count * 3).fill(1)
      const scale = p.scale / 100,
        shark = p.sample === 'tiburon',
        dragon = p.sample === 'dragon'
      for (let k = 0; k < pts.count; k++) {
        const x = (pts.getX(k) - b.min.x) / scale,
          y = Math.abs(pts.getY(k)) / scale,
          z = pts.getZ(k) / scale
        const dark = shark
          ? Math.hypot(x - 23, y - 14, z - 16.4) < 4.09
          : Math.hypot(x - (dragon ? 20.8 : 12.8), y - 13.45, (z - 24.2) * 1.39) < 3.7
        if (dark) colors.set([0.026, 0.049, 0.091], 3 * k)
        else if (!shark && !dragon && y > 21 && z > 6) colors.set([1, 0.24, 0.49], 3 * k)
      }
      mat.vertexColors = true
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    }
    const piece = new T.Mesh(geo, mat)
    piece.matrixAutoUpdate = false
    obj.add(piece)
  })
  paint(obj, p)
  return obj
}
export function paint(obj, p) {
  obj?.children.forEach((m, j) =>
    m.material.color.set(j === 0 || (p.mode === 'joints' && j % 2 === 0) ? p.colors[0] : p.colors[1]),
  )
}
export function neutral(obj) {
  const copy = obj.clone()
  copy.children.forEach((m) => m.matrix.identity())
  copy.updateMatrixWorld(true)
  return copy
}
export function pose(obj, d, p, phase, strength) {
  const parts = obj.children
  for (const m of parts) m.matrix.identity()
  const amt = strength / 100
  if (amt > 0) {
    if (p.mode === 'twist') {
      const z = d.actual.max[2] * 0.21 * (1 - Math.cos(phase)) * amt
      parts[0].matrix.makeRotationZ(T.MathUtils.degToRad(z * d.twistRate)).setPosition(0, 0, z)
    } else if (p.mode === 'spring') {
      parts[0].matrix.makeScale(1, 1, 1 + amt * 0.115 * Math.sin(phase))
    } else if (d.hierarchy) {
      for (const { from, to, joint } of d.hierarchy) {
        const [x, y] = d.pivots[joint]
        const a = 9 * Math.sin(phase - (joint + 1) * 0.96) * amt
        parts[to].matrix
          .copy(parts[from].matrix)
          .multiply(new T.Matrix4().makeTranslation(x, y, 0))
          .multiply(new T.Matrix4().makeRotationZ(T.MathUtils.degToRad(a)))
          .multiply(new T.Matrix4().makeTranslation(-x, -y, 0))
      }
    } else {
      const chains = d.chains || [d.pivots.map((_, j) => j + 1)]
      chains.forEach((chain, n) => {
        const matrix = new T.Matrix4()
        for (const k of chain) {
          const [x, y] = d.pivots[k - 1]
          const a =
            (d.chains ? (n ? 1 : -1) * 5 * (1 - Math.cos(phase)) : 9 * Math.sin(phase - k * 0.96)) * amt
          matrix
            .multiply(new T.Matrix4().makeTranslation(x, y, 0))
            .multiply(new T.Matrix4().makeRotationZ(T.MathUtils.degToRad(a)))
            .multiply(new T.Matrix4().makeTranslation(-x, -y, 0))
          parts[k].matrix.copy(matrix)
        }
      })
    }
  }
  for (const m of parts) m.matrixWorldNeedsUpdate = true
}
