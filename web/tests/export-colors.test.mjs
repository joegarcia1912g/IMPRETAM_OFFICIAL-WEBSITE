import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
} from 'three'
import { mf, stl, stlZip } from '../src/export/export.js'
import { toys } from '../src/geometry/toys.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const inks = ['#EA3061', '#10A8B4', '#FFC059']
const material = (color) => new MeshStandardMaterial({ color })
const cube = (name, color, x) => {
  const mesh = new Mesh(new BoxGeometry(), material(color))
  mesh.name = name
  mesh.position.x = x
  return mesh
}
const read = async (model, slicer) => {
  const file = mf(model, slicer)
  assert.equal(file.type, 'model/3mf')
  const zip = unzipSync(new Uint8Array(await file.arrayBuffer()))
  const text = (path) => strFromU8(zip[path])
  const xml = text('3D/3dmodel.model')
  const palette = Array.from(xml.matchAll(/displaycolor="([^"]+)"/g), (m) => m[1])
  const faces = Array.from(xml.matchAll(/<triangle [^>]*p1="(\d+)"([^>]*)\/>/g), (m) => ({
    index: Number(m[1]),
    paint: m[2].match(/(?:paint_color|slic3rpe:mmu_segmentation)="(\w+)"/)?.[1],
  }))
  assert.ok(faces.every((f) => f.index < palette.length))
  assert.match(xml, /name="Application">IMPRETAM</)
  return { zip, text, xml, palette, faces }
}

const model = new Group()
model.add(
  cube('Lomo', inks[0], 0),
  cube('Franja', inks[1], 2),
  cube('Aleta', inks[2], 4),
  cube('Otra', inks[0], 6),
)
// Lighting used in preview-only meshes must not add a spool.
const shaded = model.children[2]
shaded.geometry.setAttribute('color', new BufferAttribute(new Float32Array(72).fill(0.05), 3))
shaded.material.vertexColors = true
const engraving = new Group().add(
  cube('Base', inks[0], 0),
  cube('Texto', inks[1], 2),
  cube('Marca', inks[2], 4),
)
for (const slicer of ['bambu', 'orca', 'prusa']) {
  const { text, xml, palette, faces } = await read(model, slicer)
  assert.deepEqual(palette, inks)
  assert.equal(xml.match(/<triangle /g).length, 48)
  assert.doesNotMatch(xml, /paint_color|mmu_segmentation/, 'Las piezas uniformes siguen editables por extrusor')
  if (slicer === 'bambu') {
    // Studio 2.9.2 converts standard colors to a texture and drops part assignments.
    assert.equal(/ (pid|pindex|p[123])="/.test(xml), false, 'Evitar la conversión de colores del 3MF externo')
  } else {
    assert.deepEqual(
      faces.map((f) => f.index),
      Array.from({ length: 48 }, (_, i) => Math.floor(i / 12) % 3),
    )
  }
  const prusa = slicer === 'prusa'
  const meta = text(prusa ? 'Metadata/Slic3r_PE_model.config' : 'Metadata/model_settings.config')
  const config = text(prusa ? 'Metadata/Slic3r_PE.config' : 'Metadata/project_settings.config')
  assert.deepEqual(
    Array.from(meta.matchAll(/key="extruder" value="(\d+)"/g), (m) => Number(m[1])),
    [1, 2, 3, 1],
  )
  assert.doesNotMatch(config, /temperature|printer|nozzle|filament_(?:diameter|type|settings_id)/i)
  if (prusa) {
    assert.ok(config.includes('\n; extruder_colour = ' + inks.join(';') + '\n'))
    assert.ok(config.includes('\n; filament_colour = ' + inks.join(';') + '\n'))
    assert.match(xml, /xmlns:slic3rpe=/)
    assert.match(text('[Content_Types].xml'), /Slic3r_PE.config" ContentType="text\/plain"/)
  } else {
    assert.deepEqual(JSON.parse(config), { filament_colour: inks })
    assert.match(xml, /xmlns:BambuStudio=/)
    assert.match(
      text('[Content_Types].xml'),
      /project_settings.config" ContentType="application\/json"/,
    )
  }
  const mixed = await read(engraving, slicer)
  assert.deepEqual(mixed.palette, inks)
  assert.match(mixed.xml, prusa ? /slic3rpe:mmu_segmentation="0C"/ : /paint_color="0C"/)
  assert.equal(mixed.faces.length, 36)
  assert.ok(mixed.faces.every((f) => f.paint === ['4', '8', '0C'][f.index]))
}

// Production case: five individually editable rings, three distinct slots.
const params = Object.fromEntries(toys.orbita.fields.map((f) => [f.key, f.value]))
const rings = toys.orbita.build({ ...params, diametro: 80, aros: 5 })
assert.deepEqual(analyzeSTL(await stl(rings).arrayBuffer()).size, [80, 80, Math.fround(7.2)])
const orbit = await read(rings, 'bambu')
const expected = ['#6638E9', '#FF9138', '#F3659A']
assert.deepEqual(orbit.palette, expected)
assert.deepEqual(JSON.parse(orbit.text('Metadata/project_settings.config')), { filament_colour: expected })
const settings = orbit.text('Metadata/model_settings.config')
const slots = [1, 2, 3, 1, 2]
for (const [i, slot] of slots.entries()) {
  const id = i + 3
  assert.ok(orbit.xml.includes(`<component objectid="${id}"/>`))
  assert.ok(settings.includes(`<part id="${id}" subtype="normal_part"><metadata key="name" value="Aro ${i + 1}"/><metadata key="extruder" value="${slot}"/>`))
}
assert.equal(/ (pid|pindex|p[123]|paint_color)="/.test(orbit.xml), false)
const standard = await read(rings, 'other')
assert.deepEqual(standard.palette, expected)
assert.deepEqual(Array.from(standard.xml.matchAll(/pindex="(\d+)"/g), (m) => +m[1] + 1), slots)
assert.equal(standard.faces.length, 48960)
assert.equal(orbit.xml.match(/<triangle /g).length, standard.faces.length)
const twoTones = toys.orbita.build({ ...params, aros: 5, acento: params.primario })
const two = await read(twoTones, 'bambu')
assert.deepEqual(two.palette, expected.slice(0, 2))
assert.deepEqual(
  Array.from(two.text('Metadata/model_settings.config').matchAll(/key="extruder" value="(\d+)"/g), (m) => +m[1]),
  [1, 2, 1, 1, 2],
)
const plain = await read(new Group().add(cube('A', inks[0], 0), cube('B', inks[0], 2)), 'bambu')
assert.equal(plain.faces.length, 24)

// A single imported STL can have a real, constant RGB value per triangle.
const painted = new BoxGeometry().toNonIndexed()
const rgb = new Float32Array(painted.attributes.position.count * 3)
for (let i = 0; i < rgb.length / 3; i++) new Color(inks[Math.floor(i / 3) % 3]).toArray(rgb, i * 3)
painted.setAttribute('color', new BufferAttribute(rgb, 3))
painted.userData.painted = true
const loaded = await read(new Mesh(painted, material('#CCCCCC')), 'bambu')
assert.deepEqual(loaded.palette, inks)
assert.deepEqual(
  loaded.faces.map((f) => f.paint),
  Array(4).fill(['4', '8', '0C']).flat(),
)

// Color regions split for display are open. Keep all six regions as one
// closed, scaled part when exporting either 3MF or a ZIP of STL files.
const patches = new Group()
patches.userData.facePaint = true
const vertices = new BoxGeometry(2, 3, 4).toNonIndexed().attributes.position.array
for (let i = 0; i < 6; i++) {
  const side = new BufferGeometry()
  side.setAttribute('position', new BufferAttribute(vertices.slice(18 * i, 18 * i + 18), 3))
  patches.add(new Mesh(side, material(inks[i % 3])))
}
patches.scale.setScalar(2)
const files = Object.values(unzipSync(new Uint8Array(await stlZip(patches).arrayBuffer())))
assert.equal(files.length, 1)
assert.deepEqual(analyzeSTL(files[0]).size, [4, 6, 8])
for (const slicer of ['bambu', 'orca', 'prusa']) {
  const { palette, xml, faces } = await read(patches, slicer)
  assert.deepEqual(palette, inks)
  assert.equal(xml.match(/<mesh>/g).length, 1)
  assert.equal(xml.match(/<vertex /g).length, 8)
  assert.deepEqual(
    faces.map((f) => f.paint),
    Array(2).fill(['4', '4', '8', '8', '0C', '0C']).flat(),
  )
}

// Slots outside the native paint range must still carry standard 3MF p1.
const many = new BufferGeometry()
const points = new Float32Array(32 * 9)
const materials = []
for (let j = 0; j < 32; j++) {
  points.set([j, 0, 0, j, 1, 0, j, 0, 1], j * 9)
  many.addGroup(j * 3, 3, j)
  materials.push(material(0xaabb00 + j))
}
many.setAttribute('position', new BufferAttribute(points, 3))
const multi = new Mesh(many, materials)
const large = await read(multi, 'orca')
assert.deepEqual(
  [14, 15, 16, 17, 31].map((i) => large.faces[i].paint),
  ['CC', 'DC', 'EC', '0FC', 'EFC'],
)
const limited = await read(multi, 'prusa')
assert.equal(limited.faces[14].paint, 'CC')
assert.equal(limited.faces[15].paint, undefined)
assert.equal(limited.faces[31].index, 31)

const grouped = new BoxGeometry()
for (const g of grouped.groups) g.materialIndex %= 3
const result = await read(new Mesh(grouped, inks.map(material)), 'prusa')
assert.deepEqual(
  result.faces.map((f) => f.paint),
  Array(2).fill(['4', '4', '8', '8', '0C', '0C']).flat(),
)
for (const generic of [undefined, 'other']) {
  const { zip, xml, palette } = await read(engraving, generic)
  assert.deepEqual(palette, inks)
  assert.doesNotMatch(xml, /paint_color|slic3rpe|BambuStudio/)
  assert.ok(!Object.keys(zip).some((k) => k.endsWith('.config')))
}
console.log('✓ Paletas 3MF, extrusores, pintura por cara y colores de vista previa')
