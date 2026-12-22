import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { zipSync, strToU8 } from 'fflate'
import { listModelArchive } from '../src/tools/model-archive.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const packet = (file, items, level = 6) =>
  new File(
    [
      zipSync(
        Object.fromEntries(
          Object.entries(items).map(([name, data]) => [
            name,
            typeof data === 'string' ? strToU8(data) : data,
          ]),
        ),
        { level },
      ),
    ],
    file,
  )
const mesh =
  '<mesh><vertices><vertex x="0" y="0" z="0"/><vertex z="0" y="0" x="1"/>' +
  '<vertex x="0" y="1" z="0"/></vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh>'
const model = (resources, build = '<item objectid="1"/>', unit = 'millimeter') =>
  '<model unit="' +
  unit +
  '"><resources>' +
  resources +
  '</resources><build>' +
  build +
  '</build></model>'
const archive = (xml) => packet('impresión.3mf', { '3D/3dmodel.model': xml })
const object = '<object id="1" name="Tapa &amp; base.stl">' + mesh + '</object>'
const single = archive(model(object))
const vertices = (view, face = 0) =>
  Array.from({ length: 9 }, (_, j) => view.getFloat32(96 + face * 50 + j * 4, true))
async function open(option) {
  const file = await option.open()
  assert.ok(file instanceof File)
  assert.equal(file.size, option.bytes)
  assert.equal(file.type, 'model/stl')
  assert.equal(file.name, option.name)
  const view = new DataView(await file.arrayBuffer())
  assert.equal(view.getUint32(80, true), (file.size - 84) / 50)
  return view
}

const [one] = await listModelArchive(single)
assert.equal(one.name, 'Tapa & base.stl')
assert.equal(one.buildItem, 0)
assert.deepEqual(vertices(await open(one)), [0, 0, 0, 1, 0, 0, 0, 1, 0])

const duplicate = '<item objectid="1"/>'.repeat(2)
const mirror = '<item objectid="1" transform="-1 0 0 0 1 0 0 0 1 2 0 0"/>'
const multi = archive(
  model(object + '<object id="2">' + mesh + '</object>', duplicate + mirror, 'inch'),
)
const options = await listModelArchive(multi)
assert.deepEqual(
  options.map((o) => o.buildItem),
  [-1, 0, 2],
)
assert.equal(options[0].bytes, 184)
assert.notEqual(options[1].name, options[2].name)
const group = await open(options[0])
const reflected = await open(options[2])
assert.deepEqual(vertices(group, 1), vertices(reflected))
assert.deepEqual(vertices(reflected).map(Math.round), [51, 0, 0, 51, 25, 0, 25, 0, 0])
assert.equal(reflected.getFloat32(92, true), 1)

const bambu = packet('Bambu.3MF', {
  '_rels/.rels':
    '<Relationships><Relationship Target="/3D/Principal.model" Type="http://example.test/3dmodel"/></Relationships>',
  '3D/3dmodel.model': '<invalid>',
  '3D/Principal.model': model(
    '<object id="1"><components>' +
      '<component objectid="3" p:path="/3D/Objects/SUB.model"/>' +
      '<component objectid="3" p:path="Objects/sub.model" transform="1 0 0 0 1 0 0 0 1 30 0 0"/>' +
      '</components></object>',
    '<item objectid="1" transform="0 1 0 -1 0 0 0 0 1 100 200 0"/>',
  ),
  '3D/Objects/sub.model': model('<object id="3">' + mesh + '</object>', '', 'centimeter'),
  'Metadata/model_settings.config':
    '<config><object id="1"><metadata key="name" value="Soporte"/>' +
    '<part id="3"><metadata key="name" value="Pata"/></part></object></config>',
})
const parts = await listModelArchive(bambu)
assert.deepEqual(
  parts.map((o) => o.buildItem),
  [0, undefined, undefined],
)
assert.match(parts[0].name, /Conjunto completo.*Soporte/)
assert.match(parts[1].name, /Pata/)
assert.deepEqual(vertices(await open(parts[0]), 1), [100, 230, 0, 100, 240, 0, 90, 230, 0])
assert.deepEqual(vertices(await open(parts[2])), vertices(await open(parts[0]), 1))

// Adjacent solid color regions need a true boolean union. Closed objects
// without contact, and broken input, keep their exact original triangles.
const cube =
  '<object id="1"><mesh><vertices>' +
  ['000', '100', '110', '010', '001', '101', '111', '011']
    .map(([x, y, z]) => '<vertex x="' + x + '" y="' + y + '" z="' + z + '"/>')
    .join('') +
  '</vertices><triangles>' +
  ['021', '032', '456', '467', '015', '054', '126', '165', '237', '276', '304', '347']
    .map(([a, b, c]) => '<triangle v1="' + a + '" v2="' + b + '" v3="' + c + '"/>')
    .join('') +
  '</triangles></mesh></object>'
async function cubes(dx, resource = cube) {
  const file = archive(
    model(
      resource,
      '<item objectid="1"/><item objectid="1" transform="1 0 0 0 1 0 0 0 1 ' + dx + ' 0 0"/>',
    ),
  )
  const [assembly] = await listModelArchive(file)
  return (await assembly.open()).arrayBuffer()
}
const united = analyzeSTL(await cubes(1))
assert.deepEqual(united.size, [2, 1, 1])
assert.equal(united.volume, 0.002)
assert.equal(united.area, 0.1)
const apart = await cubes(2)
assert.equal(apart.byteLength, 84 + 50 * 24)
assert.equal(analyzeSTL(apart).area, 0.12)
const broken = await cubes(1, cube.replace(/<triangle [^>]+\/>/, ''))
assert.equal(broken.byteLength, 84 + 50 * 22)
assert.throws(() => analyzeSTL(broken), /bordes abiertos/)

// Two repeated resources, one in a separate production document, interleaved
// in build order. The second plate is offset by hundreds of mm and rotated.
const pair =
  '<object id="9"><components>' +
  '<component p:path="/3D/Objects/detail.model" objectid="1"/>' +
  '<component p:path="/3D/Objects/detail.model" objectid="1" transform="1 0 0 0 1 0 0 0 1 2 0 0"/>' +
  '</components></object>'
const plateModel = model(
  cube + pair,
  '<item objectid="9" transform="1 0 0 0 1 0 0 0 1 10 4 0"/>' +
    '<item objectid="1" transform="1 0 0 0 1 0 0 0 1 15 4 0"/>' +
    '<item objectid="9" transform="0 1 0 -1 0 0 0 0 1 400 400 0"/>' +
    '<item objectid="1" transform="1 0 0 0 1 0 0 0 1 399 405 0"/>',
)
const instance = (object, index) =>
  '<model_instance><metadata key="object_id" value="' +
  object +
  '"/>' +
  (index === undefined ? '' : '<metadata key="instance_id" value="' + index + '"/>') +
  '<metadata key="identify_id" value="1234"/></model_instance>'
const plate = (n, name, refs) =>
  '<plate><metadata key="plater_id" value="' +
  n +
  '"/>' +
  '<metadata key="plater_name" value="' +
  name +
  '"/>' +
  refs +
  '</plate>'
const project = (settings, previews = {}) =>
  listModelArchive(
    packet('Placas.3mf', {
      '3D/3dmodel.model': plateModel,
      '3D/Objects/detail.model': model(cube, ''),
      'Metadata/model_settings.config':
        '<config><object id="9"><metadata key="name" value="Par"/></object>' +
        settings +
        '<assemble><assemble_item object_id="1" instance_id="1" transform="1 0 0 0 1 0 0 0 1 0 0 0"/></assemble></config>',
      ...previews,
    }),
  )
const first = plate(1, 'Cuerpo &amp; base', instance(1, 0) + instance(9, 0))
const second = plate(4, 'Tapa', instance(9, 1) + instance(1, 1)).replaceAll('plater_', 'plate_')
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)
const corrupt = Buffer.from(pixel)
corrupt[43] ^= 1
const [whole, base, lid, ...pieces] = await project(second + first, {
  'Metadata/plate_1_small.png': corrupt,
  'Metadata/plate_1.png': pixel,
  'Metadata/plate_4_small.png': '<svg/>',
  'Metadata/plate_4.png': new Uint8Array(400001),
  'Metadata/plate_2.png': pixel,
})
assert.deepEqual(whole.plates, [1, 4])
assert.equal(whole.buildItem, -1)
assert.deepEqual(analyzeSTL(await open(whole)).size, [390, 402, 1])
assert.deepEqual(
  [base, lid].map((p) => [p.plate, p.isPlate, p.plates, p.buildItem]),
  [
    [1, true, [1], undefined],
    [4, true, [4], undefined],
  ],
)
assert.match(base.name, /Placa 1.*Cuerpo & base/)
assert.match(lid.name, /Placa 4.*Tapa/)
assert.equal(base.preview.type, 'image/png')
assert.deepEqual(Buffer.from(await base.preview.arrayBuffer()), pixel)
assert.equal(lid.preview, undefined)
assert.deepEqual(analyzeSTL(await open(base)).size, [6, 1, 1])
assert.deepEqual(analyzeSTL(await open(lid)).size, [1, 6, 1])
assert.deepEqual(
  pieces.map((p) => p.plates),
  [[1], [1], [4], [4], [1], [1], [4], [4]],
)
assert.deepEqual(
  pieces.slice(0, 4).map((p) => p.buildItem),
  [0, 1, 2, 3],
)
assert.equal(
  (await project(first)).some((p) => p.isPlate),
  false,
)
for (const bad of [
  first + plate(2, 'Conflicto', instance(1, 0)),
  first + plate(1, 'Duplicada', instance(1, 1)),
  first + '<plate>',
  plate(1, 'Ambigua', instance(1)) + plate(2, 'Fuera', instance(9, 3)),
]) {
  const rows = await project(bad)
  assert.ok(rows.every((p) => !p.isPlate && !p.plates.length))
  assert.deepEqual(analyzeSTL(await open(rows[0])).size, [390, 402, 1])
}
const partial = await project(first + plate(2, 'Incompleta', instance(9, 1) + instance(500, 0)))
assert.deepEqual(
  partial.filter((p) => p.isPlate).map((p) => p.plate),
  [1],
)
assert.deepEqual(partial.find((p) => p.buildItem === 2).plates, [])

const shark = new File(
  [readFileSync(new URL('../../examples/kit-card/tiburon.3mf', import.meta.url))],
  'tiburon.3mf',
)
const [card, ...colors] = await listModelArchive(shark)
assert.match(card.name, /Conjunto completo/)
assert.ok(colors.length > 1)
const kit = analyzeSTL(await (await card.open()).arrayBuffer())
assert.deepEqual(
  kit.size.map((x) => +x.toFixed(5)),
  [158, 130, 1.8],
)
assert.ok(Math.abs(kit.volume - 14.017752) < 0.00001)

for (const level of [0, 6]) {
  const raw = new Uint8Array(await (await one.open()).arrayBuffer())
  const zip = packet(
    'descargas.ZIP',
    {
      'diseños/tapa.STL': raw,
      'obj/soporte.obj': 'v 0 0 1\n'.repeat(50000),
      'proyecto.3mf': new Uint8Array(await single.arrayBuffer()),
      '__MACOSX/falso.stl': 'meta',
      'foto.png': 'foto',
      'extra.zip': 'zip',
    },
    level,
  )
  const rows = await listModelArchive(zip)
  assert.deepEqual(
    rows.map((o) => o.format),
    ['stl', 'obj', '3mf'],
  )
  assert.equal(rows[0].name, 'diseños/tapa.STL')
  assert.equal((await rows[0].open()).name, 'tapa.STL')
  assert.deepEqual(new Uint8Array(await (await rows[0].open()).arrayBuffer()), raw)
  assert.equal((await rows[1].open()).size, 400000)
  assert.equal((await listModelArchive(await rows[2].open()))[0].name, one.name)
}

// Many XML chunks and a deflate stream spanning multiple input blocks.
const large = archive(model(object.replace(/<triangle [^>]+\/>/, (t) => t.repeat(10000))))
assert.equal((await open((await listModelArchive(large))[0])).byteLength, 500084)
const cycle = '<object id="1"><components><component objectid="1"/></components></object>'
await assert.rejects(listModelArchive(archive(model(cycle))), /3MF/)
await assert.rejects(listModelArchive(archive('<!DOCTYPE model>' + model(object))), /3MF/)
await assert.rejects(listModelArchive(archive(model(object, '<item objectid="2"/>'))), /3MF/)
await assert.rejects(listModelArchive(archive(model(object, '', 'kilometro'))), /3MF/)
const [badIndex] = await listModelArchive(archive(model(object.replace('v3="2"', 'v3="3"'))))
await assert.rejects(badIndex.open(), /3MF/)
await assert.rejects(listModelArchive(packet('nada.zip', { 'solo.pdf': 'foo' })), /STL/)
await assert.rejects(listModelArchive(packet('mal.zip', { '../sub.obj': 'x' })), /ZIP/)
await assert.rejects(listModelArchive(new File(['broken'], 'mal.zip')), /ZIP/)
for (const [name, size] of [
  ['big.3mf', 80e6 + 1],
  ['big.zip', 180e6 + 1],
])
  await assert.rejects(listModelArchive({ name, size }), /MB/)
const abort = AbortSignal.abort()
await assert.rejects(listModelArchive(single, abort), { name: 'AbortError' })
await assert.rejects(one.open(abort), { name: 'AbortError' })

// Corrupt CRC and falsified uncompressed length must fail during extraction.
for (const [field, value] of [
  [16, 0],
  [24, 10],
  [24, 24e6 + 1],
]) {
  const zip = packet('bad.zip', { 'part.obj': 'x'.repeat(50000) })
  const data = new DataView(await zip.arrayBuffer())
  const cd = data.getUint32(data.byteLength - 6, true)
  data.setUint32(cd + field, value, true)
  const list = listModelArchive(new File([data], 'alterado.zip'))
  if (value > 24e6) await assert.rejects(list, /24 MB/)
  else await assert.rejects((await list)[0].open(), /ZIP/)
}
console.log('✓ ZIP y 3MF, transformaciones, placas Bambu y Orca, miniaturas, STL binario y límites')
