import { ShapeUtils, Vector2 } from 'three'

// Only geometry from this file is used. OBJ material, texture and external
// references are irrelevant to cutting a solid and are never loaded.
export function readOBJ(buffer, makeSolid, _item, info = {}) {
  let source
  try {
    source = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    throw Error('El OBJ debe ser un archivo de texto. También puedes exportarlo como STL.')
  }
  if (/^[ \t]*usemtl[ \t]+(?!off\b|none\b)\S/im.test(source)) info.painted = true
  const vertices = [],
    triangles = []
  const bad = (line) => {
    throw Error('La línea ' + line + ' del OBJ contiene una coordenada o una cara inválida.')
  }
  const tooLarge = () => {
    throw Error('Simplifica el OBJ a 300 000 triángulos o menos antes de abrirlo.')
  }
  let line = 0
  for (const entry of source.replace(/\\\r?\n/g, ' ').matchAll(/[^\r\n]*(?:\r\n?|\n|$)/g)) {
    line++
    const row = entry[0].split('#', 1)[0].trim()
    if (!/^[vf]\s/.test(row)) continue
    if (row.length > 160000) tooLarge()
    const values = row.split(/\s+/)
    if (values.length < 4) bad(line)
    const count = vertices.length / 3
    if (values[0] === 'v') {
      if (count >= 900000) tooLarge()
      for (const value of values.slice(1, 4)) {
        const coord = Number(value)
        if (!Number.isFinite(coord) || Math.abs(coord) > 1e7) bad(line)
        vertices.push(coord)
      }
      continue
    }
    if (values.length > 4097 || triangles.length / 3 + values.length - 3 > 300000) tooLarge()
    const face = values.slice(1).map((v) => {
      const token = v.split('/', 1)[0]
      if (!/^[+-]?\d+$/.test(token)) bad(line)
      const num = Number(token)
      const index = num < 0 ? count + num : num - 1
      if (index < 0 || index >= count) bad(line)
      return index
    })
    if (face[0] === face.at(-1)) face.pop()
    if (face.length < 3 || new Set(face).size !== face.length) bad(line)
    if (face.length === 3) {
      triangles.push(...face)
      continue
    }

    // Use the dominant component of Newell's normal to project concave
    // polygons and restore the original winding after triangulation.
    const normal = [0, 0, 0]
    for (let j = 0; j < face.length; j++) {
      const a = 3 * face[j],
        b = 3 * face[(j + 1) % face.length]
      for (let axis = 0; axis < 3; axis++) {
        const x = (axis + 1) % 3,
          y = (axis + 2) % 3
        normal[axis] += (vertices[a + x] - vertices[b + x]) * (vertices[a + y] + vertices[b + y])
      }
    }
    const abs = normal.map(Math.abs)
    const axis = abs.indexOf(Math.max(...abs))
    if (!abs[axis]) bad(line)
    const x = (axis + 1) % 3,
      y = (axis + 2) % 3
    const points = face.map((n) => new Vector2(vertices[n * 3 + x], vertices[n * 3 + y]))
    const faces = ShapeUtils.triangulateShape(points, [])
    if (faces.length !== face.length - 2) bad(line)
    for (const [a, b, c] of faces) {
      if (normal[axis] < 0) triangles.push(face[c], face[b], face[a])
      else triangles.push(face[a], face[b], face[c])
    }
  }
  if (triangles.length < 12 || vertices.length < 12)
    throw Error('El OBJ debe incluir las caras de un sólido cerrado.')
  return [makeSolid(new Float32Array(vertices), new Uint32Array(triangles))]
}
