import assert from 'node:assert/strict'
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate'
import Module from 'manifold-3d'
import { BoxGeometry, BufferAttribute, Color, Group, Mesh, MeshStandardMaterial } from 'three'
import { fromVertexColors, geometryFromMeshes, hasFileColors, modelWithColors } from '../src/editor/archivo-color.js'
import { generate } from '../src/flex/engine.js'
import { mf, stl, stlZip } from '../src/export/export.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const M = await Module()
M.setup()
const params = { filename: 'pieza.3mf', raw: true, body: -1, positions: [], mode: 'joints',
  axis: 'x', scale: 100, buildItem: -1, previewColors: true }
const read = (bytes, changes) => geometryFromMeshes(generate(M, { ...params, ...changes }, bytes))
const sample = new Group()
const colors = ['000099', 'fe9ba0']
for (const color of colors)
  sample.add(new Mesh(new BoxGeometry(5,4,8), new MeshStandardMaterial({ color: '#' + color })))
const check = group => {
  assert.deepEqual(group.children.map(mesh => mesh.material.color.getHexString()).sort(), colors)
  assert.equal(group.userData.colorPartial, false)
  for (const mesh of group.children) {
    mesh.geometry.computeBoundingBox()
    const { min, max } = mesh.geometry.boundingBox
    if (mesh.material.color.getHexString() === colors[0]) assert.ok(max.x <= 0)
    else assert.ok(min.x >= 0)
  }
}
const xmlPath = '3D/3dmodel.model'
async function editArchive(slicer, change, extra) {
  const files = unzipSync(new Uint8Array(await mf(sample, slicer).arrayBuffer()))
  files[xmlPath] = strToU8(change(strFromU8(files[xmlPath])))
  extra?.(files)
  return zipSync(files).buffer
}

for (const slicer of ['bambu', 'orca', 'prusa', 'other', undefined]) {
  for (const x of [5, 7]) {
    // Adjacent volumes must quote as a single closed exterior. Separate
    // volumes must retain their individual material and relative placement.
    sample.children[1].position.x = x
    const source = await mf(sample, slicer).arrayBuffer()
    const geo = read(source)
    assert.ok(hasFileColors(geo))
    assert.equal(geo.userData.painted, true)
    const model = modelWithColors(geo.clone().scale(2,2,2))
    check(model)
    assert.equal(model.userData.facePaint, x === 5)
    const quote = analyzeSTL(await stl(model).arrayBuffer())
    assert.equal(quote.volume, 2.56)
    const files = unzipSync(new Uint8Array(await stlZip(model).arrayBuffer()))
    assert.equal(Object.keys(files).length, x === 5 ? 1 : 2)
    for (const data of Object.values(files)) analyzeSTL(data)
    const reopened = modelWithColors(read(await mf(model.clone(), slicer).arrayBuffer()))
    check(reopened)
    assert.equal(analyzeSTL(await stl(reopened).arrayBuffer()).volume, quote.volume)
  }
}

// An external slicer can use a project palette and extruder assignments
// instead of per-triangle 3MF materials, or an object-wide colour group.
const noFace = xml => xml.replace(/ pid="1" p1="\d+"/g, '')
const settingsOnly = xml => noFace(xml).replace(/ pid="1" pindex="\d+"/g, '')
  .replace(/<basematerials.*?<\/basematerials>/, '')
for (const slicer of ['bambu','orca','prusa']) {
  const bytes = await editArchive(slicer, settingsOnly)
  check(modelWithColors(read(bytes)))
}
const standard = await editArchive('other', xml => noFace(xml)
  .replaceAll('basematerials', 'm:colorgroup').replace(/<base name="[^"]+" displaycolor="/g, '<m:color color="'))
check(modelWithColors(read(standard)))
const broken = await editArchive('bambu', settingsOnly, files => {
  files['Metadata/project_settings.config'] = strToU8('{bad')
})
const missing = read(broken)
assert.equal(hasFileColors(missing), false)
assert.equal(missing.userData.colorPartial, true)
assert.equal(missing.userData.painted, true)
const partial = await editArchive('other', xml => xml.replace('<triangle ', '<triangle paint_color="incompatible" '))
assert.equal(read(partial).userData.colorPartial, true)
const unpainted = read(await editArchive('other', settingsOnly))
assert.equal(hasFileColors(unpainted), false)
assert.equal(modelWithColors(unpainted, '#aa11bb').children[0].material.color.getHexString(), 'aa11bb')

// Three's binary STL reader exposes linear colours repeated at all three corners.
const box = new BoxGeometry(2,3,4).toNonIndexed()
const rgb = new Float32Array(box.attributes.position.count * 3)
for (let i = 0; i < rgb.length; i += 3) new Color('#' + colors[i < 9 ? 1 : 0]).toArray(rgb, i)
box.setAttribute('color', new BufferAttribute(rgb, 3))
const painted = modelWithColors(fromVertexColors(box))
assert.ok(painted.userData.facePaint)
assert.equal(analyzeSTL(await stl(painted).arrayBuffer()).volume, 0.024)
for (const slicer of ['bambu', 'orca', 'prusa']) {
  const bytes = await mf(painted, slicer).arrayBuffer()
  const loaded = read(bytes)
  assert.equal(loaded.userData.colorPartial, false)
  assert.deepEqual(modelWithColors(loaded).children.map(m => m.material.color.getHexString()).sort(), colors)
  // Simple native paint marks may be the only indication of colour.
  const files = unzipSync(new Uint8Array(bytes))
  files[xmlPath] = strToU8(settingsOnly(strFromU8(files[xmlPath])))
  delete files[slicer === 'prusa' ? 'Metadata/Slic3r_PE_model.config' : 'Metadata/model_settings.config']
  const native = read(zipSync(files).buffer)
  assert.equal(native.userData.colorPartial, false)
  assert.deepEqual(modelWithColors(native).children.map(m => m.material.color.getHexString()).sort(), colors)
}
console.log('Color 3MF y STL verificado en el visor, cotización, ZIP e ida y vuelta con escala.')
