import { modelParts } from './export-parts.js'
import { colorTable, hasFaceMaterials, partFilaments, slicerColors } from './export-colors.js'
import { Vector3 } from 'three'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { zipSync, strToU8 } from 'fflate'
export function stl(model) {
  model.updateMatrixWorld(true)
  return new Blob([new STLExporter().parse(model, { binary: true })], { type: 'model/stl' })
}

const xml = '<?xml version="1.0" encoding="UTF-8"?>'
const safe = (str) =>
  String(str)
    .replace(/[^\p{L}\d _-]/gu, '_')
    .slice(0, 80)
const color = (m) => '#' + m.material.color.getHexString().toUpperCase()

export function stlZip(model, basename = 'IMPRETAM') {
  const files = {}
  for (const [k, part] of modelParts(model).entries()) {
    const name = safe(part.name).replaceAll(' ', '_')
    const number = String(k + 1).padStart(2, '0')
    const hue =
      part.meshes.length === 1 && !hasFaceMaterials(part.meshes[0])
        ? '-' + color(part.meshes[0]).slice(1)
        : ''
    const binary = new STLExporter().parse(part.model, { binary: true })
    files[`${safe(basename)}-${number}-${name}${hue}.stl`] = new Uint8Array(
      binary.buffer,
      binary.byteOffset,
      binary.byteLength,
    )
  }
  return new Blob([zipSync(files, { level: 4 })], { type: 'application/zip' })
}

// Keep a shared vertex table across touching surface patches of one solid,
// but create a separate table for each independent volume.
function encode(part, colors, offset, byPart) {
  let base,
    painted = false
  const paintFaces = part.meshes.length > 1 || part.meshes.some(hasFaceMaterials)
  const vertices = [],
    faces = [],
    dict = new Map(),
    v = new Vector3()
  for (const mesh of part.meshes) {
    const pos = mesh.geometry.attributes.position,
      index = mesh.geometry.index
    const materialAt = colors.materialAt(mesh)
    const ids = new Uint32Array(pos.count)
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      const { x, y, z } = v,
        key = x + ',' + y + ',' + z
      if (!dict.has(key)) {
        dict.set(key, offset + vertices.length)
        vertices.push(`<vertex x="${x}" y="${y}" z="${z}"/>`)
      }
      ids[i] = dict.get(key)
    }
    const id = (k) => ids[index ? index.getX(k) : k]
    for (let j = 0; j < (index?.count ?? pos.count); j += 3) {
      const a = id(j),
        b = id(j + 1),
        c = id(j + 2)
      if (a !== b && b !== c && a !== c) {
        const mat = materialAt(j)
        base ??= mat
        const paint = paintFaces ? colors.paint[mat] : ''
        if (paint) painted = true
        const property = byPart ? '' : ` pid="1" p1="${mat}"${paint}`
        faces.push(`<triangle v1="${a}" v2="${b}" v3="${c}"${property}/>`)
      }
    }
  }
  return {
    name: safe(part.name),
    mat: base ?? 0,
    painted,
    vertices: vertices.join(''),
    triangles: faces.join(''),
    pointCount: vertices.length,
    faceCount: faces.length,
  }
}

function meshXML(vertices, triangles) {
  return `<mesh><vertices>${vertices}</vertices><triangles>${triangles}</triangles></mesh>`
}

// Bambu Studio and OrcaSlicer identify multipart models by component ID.
// PrusaSlicer identifies the same volumes by inclusive triangle intervals.
// Only describe the parts. Leave printer, speeds and materials to the user.
function modelConfig(parts, prusa) {
  let first = 0
  const tag = prusa ? 'volume' : 'part'
  const blocks = parts.map(({ name, faceCount, mat }, index) => {
    const attrs = prusa
      ? `firstid="${first}" lastid="${first + faceCount - 1}"`
      : `id="${index + 3}" subtype="normal_part"`
    first += faceCount
    const type = prusa ? 'type="volume" ' : ''
    return `<${tag} ${attrs}><metadata ${type}key="name" value="${name}"/><metadata ${type}key="extruder" value="${mat + 1}"/></${tag}>`
  })
  return (
    xml +
    `<config><object id="2"${prusa ? ' instances_count="1"' : ''}><metadata ${prusa ? 'type="object" ' : ''}key="name" value="IMPRETAM"/>${blocks.join('')}</object></config>`
  )
}

export function mf(model, slicer) {
  model.updateMatrixWorld(true)
  const meshes = []
  model.traverse((m) => {
    if (m.isMesh) meshes.push(m)
  })
  if (!meshes.length) throw Error('Modelo vacío')
  const colors = colorTable(slicer)
  const { palette } = colors
  const prusa = slicer === 'prusa',
    bbs = slicer === 'bambu' || slicer === 'orca'
  const multipart = !!slicer && !prusa
  const items = slicer ? modelParts(model) : [{ meshes, name: 'IMPRETAM' }]
  // Bambu Studio 2.9.2 (Plater.cpp) converts standard 3MF colors to a texture
  // and erases part extruders. Keep editable assignments in model_settings
  // alone for uniform parts. Faces inherit object properties, so omit both.
  const byPart = slicer === 'bambu' && !!partFilaments(items)
  let offset = 0
  const parts = items.map((item) => {
    const data = encode(item, colors, multipart ? 0 : offset, byPart)
    offset += data.pointCount
    return data
  })
  const base = palette.map((c, j) => `<base name="Color ${j + 1}" displaycolor="${c}"/>`).join('')
  let objects
  if (multipart) {
    const bodies = parts.map((p, j) => {
      const property = byPart ? '' : ` pid="1" pindex="${p.mat}"`
      return `<object id="${j + 3}" name="${p.name}" type="model"${property}>${meshXML(p.vertices, p.triangles)}</object>`
    })
    const refs = parts.map((_, j) => `<component objectid="${j + 3}"/>`)
    objects =
      bodies.join('') +
      `<object id="2" name="IMPRETAM" type="model"><components>${refs.join('')}</components></object>`
  } else {
    const data = meshXML(
      parts.map((p) => p.vertices).join(''),
      parts.map((p) => p.triangles).join(''),
    )
    objects = `<object id="2" type="model" pid="1" pindex="0">${data}</object>`
  }
  const target = { bambu: 'Bambu Studio', orca: 'OrcaSlicer', prusa: 'PrusaSlicer', other: '3MF' }[
    slicer
  ]
  const settings = slicerColors(
    slicer,
    palette,
    parts.some((p) => p.painted),
  )
  const info = target ? `<metadata name="Title">IMPRETAM · ${target}</metadata>` : ''
  const doc =
    xml +
    `<model unit="millimeter" xml:lang="es-MX" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"${settings?.namespace ?? ''}><metadata name="Application">IMPRETAM</metadata>${settings?.version ?? ''}${info}<resources><basematerials id="1">${base}</basematerials>${objects}</resources><build><item objectid="2"/></build></model>`
  const override = settings
    ? `<Override PartName="/${settings.path}" ContentType="${settings.type}"/>`
    : ''
  const files = {
    '[Content_Types].xml': strToU8(
      xml +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="config" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${override}</Types>`,
    ),
    '_rels/.rels': strToU8(
      xml +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    ),
    '3D/3dmodel.model': strToU8(doc),
  }
  if (prusa || bbs) {
    files[settings.path] = strToU8(settings.config)
    files[prusa ? 'Metadata/Slic3r_PE_model.config' : 'Metadata/model_settings.config'] = strToU8(
      modelConfig(parts, prusa),
    )
  }
  return new Blob([zipSync(files, { level: 4 })], { type: 'model/3mf' })
}
