import assert from 'node:assert/strict'
import { previewFaces, stlPreview } from '../src/editor/stl-preview.js'

// A virtual binary file exercises all records without holding a 150 MB test fixture.
function mesh(faces, size = 84 + 50 * faces) {
  const header = new ArrayBuffer(84)
  new Uint8Array(header).set(new TextEncoder().encode('solid binary'))
  new DataView(header).setUint32(80, faces, true)
  return {
    size,
    slice(start, end) {
      assert.ok(end - start <= 2000000)
      if (!start) return { arrayBuffer: () => header }
      const data = new ArrayBuffer(end - start)
      const view = new DataView(data)
      const bytes = new Uint8Array(data)
      const triangle = [-10, 5, 10, 10, 5, 10, 10, 15, 10]
      triangle.forEach((v, i) => view.setFloat32(12 + i * 4, v, true))
      for (let n = 50; n < bytes.length; n *= 2) bytes.copyWithin(n, 0, n)
      // A new elevation in the last record exercises the final partial block.
      if (end === size) for (let i = 0; i < 3; i++)
        view.setFloat32(data.byteLength - 30 + 12*i, 12, true)
      return { arrayBuffer: () => data }
    },
  }
}

assert.equal(await previewFaces(mesh(600000)), 0)
assert.equal(await previewFaces(mesh(600001)), 600001)
assert.equal(await previewFaces(mesh(3000000)), 3000000)
assert.equal(await previewFaces(new Blob(['solid abc\n' + ' '.repeat(100)])), 0)
await assert.rejects(previewFaces(mesh(3000001)), /3 000 000/)
await assert.rejects(previewFaces(mesh(1, 160000001)), /160 MB/)
await assert.rejects(previewFaces(mesh(1, 33000000)), /incompleto/)
await assert.rejects(previewFaces({ size: 33000000, slice: () => new Blob(['solid text\n' + ' '.repeat(80)]) }), /32 MB/)
await assert.rejects(previewFaces(new Blob([new Uint8Array(120)])), /incompleto/)
await assert.rejects(previewFaces(new Blob(['123'])), /incompleto/)

const faces = process.env.STL_PREVIEW_STRESS ? 3000000 : 600001
const progress = []
const result = await stlPreview(mesh(faces), faces, true, n => progress.push(n))
assert.equal(progress.at(-1), 100)
assert.deepEqual(progress, [...progress].sort((a,b) => a-b))
assert.deepEqual(result.size, [20,10,2])
assert.equal(result.faces, faces)
assert.equal(result.index.length, 6)
assert.equal(result.position.length, 18)
assert.ok(result.position.every(Number.isFinite))
assert.ok(result.index.every(v => v*3 < result.position.length))

const tiny = new ArrayBuffer(184)
const tinyView = new DataView(tiny)
for (const [row, coords] of [
  [0, [0,0,0, 25,0,0, 0,25,0]],
  [1, [0,0,50, 0.001,0,50, 0,0.001,50]],
]) coords.forEach((value, i) => tinyView.setFloat32(96 + row*50 + i*4, value, true))
const sparse = await stlPreview(new Blob([tiny]), 2)
assert.equal(sparse.index.length, 3)
assert.deepEqual(sparse.size, [25,25,50])

// A fine cube exceeds the first low-power grid's face budget. It must be
// re-clustered rather than pierced by dropping individual triangles.
const n = 70, total = 12*n*n
const cube = new ArrayBuffer(84 + total*50)
const view = new DataView(cube)
view.setUint32(80, total, true)
let offset = 84
for (const side of [0, n]) for (let axis = 0; axis < 3; axis++)
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const corners = [[x,y],[x+1,y],[x+1,y+1],[x,y+1]]
    for (const ids of [[0,1,2],[0,2,3]]) {
      ids.forEach((id, i) => {
        const coords = [side, ...corners[id]]
        for (let j = 0; j < 3; j++)
          view.setFloat32(offset + 12 + 12*i + 4*j, coords[(j+axis)%3], true)
      })
      offset += 50
    }
  }
const surface = await stlPreview(new Blob([cube]), total, true)
assert.deepEqual(surface.size, [n,n,n])
assert.ok(surface.index.length <= 18000 * 3)
const edges = new Map()
for (let i = 0; i < surface.index.length; i += 3) {
  for (let j = 0; j < 3; j++) {
    const a = surface.index[i + j], b = surface.index[i + (j+1)%3]
    const edge = Math.min(a,b) + ':' + Math.max(a,b)
    edges.set(edge, (edges.get(edge) || 0) + 1)
  }
}
assert.ok([...edges.values()].every(count => count === 2))
await assert.rejects(stlPreview(mesh(3), 4), /incompleto/)
const broken = new ArrayBuffer(134)
new DataView(broken).setFloat32(96, NaN, true)
await assert.rejects(stlPreview(new Blob([broken]), 1), /coordenadas/)
await assert.rejects(stlPreview(new Blob([new ArrayBuffer(134)]), 1), /dimensiones/)
console.log('Vista STL por bloques, límites y medidas del original verificados con', faces, 'caras')
