import { Color } from 'three'

const hex = (color) => '#' + color.getHexString().toUpperCase()

function paintedFaces(geometry) {
  // Lithophanes, recessed text and the flex examples use vertex colors to
  // simulate lighting. Only imported, explicitly painted faces carry ink.
  return (geometry.hasColors || geometry.userData.painted) && geometry.attributes.color
}

export function hasFaceMaterials(mesh) {
  return Array.isArray(mesh.material) || !!paintedFaces(mesh.geometry)
}

// Use the same first-seen palette order as colorTable. A painted solid cannot
// be described by one editable filament per part.
export function partFilaments(parts) {
  if (parts.length < 2) return null
  const groups = new Map()
  for (const { name, meshes } of parts) {
    if (meshes.length !== 1 || hasFaceMaterials(meshes[0])) return null
    const color = hex(meshes[0].material.color)
    if (!groups.has(color)) groups.set(color, [])
    groups.get(color).push(name)
  }
  return groups.size > 1 ? groups : null
}

// A native paint mark describes one unsplit facet. Material references in
// 3MF are zero-based, while the extruders in all three slicers start at one.
function paintMark(slicer, slot) {
  const prusa = slicer === 'prusa'
  const id = slot + 1
  // PrusaSlicer's TriangleStateType ends at Extruder15. Bambu/Orca
  // extend the code after 17. Keep standard p1 for every other color.
  if ((!prusa && slicer !== 'bambu' && slicer !== 'orca') || id > (prusa ? 15 : 32)) return ''
  const code =
    id < 3 ? String(4 * id) : id < 18 ? (id - 3).toString(16) + 'C' : (id - 18).toString(16) + 'FC'
  const key = prusa ? 'slic3rpe:mmu_segmentation' : 'paint_color'
  return ' ' + key + '="' + code.toUpperCase() + '"'
}

export function colorTable(slicer) {
  const slots = new Map(),
    palette = [],
    paint = []
  function slot(color) {
    const value = hex(color)
    if (!slots.has(value)) {
      slots.set(value, palette.length)
      paint.push(paintMark(slicer, palette.length))
      palette.push(value)
    }
    return slots.get(value)
  }
  function materialAt(mesh) {
    const { material, geometry } = mesh
    const colors = paintedFaces(geometry)
    if (colors) {
      // STL colors are constant over each facet, already converted to linear
      // RGB by THREE.STLLoader. Restore sRGB for the 3MF palette.
      const rgb = new Color()
      return (j) => slot(rgb.fromBufferAttribute(colors, geometry.index?.getX(j) ?? j))
    }
    if (Array.isArray(material)) {
      const groups = geometry.groups
      const ids = new Uint32Array((geometry.index?.count ?? geometry.attributes.position.count) / 3)
      for (const { start, count, materialIndex } of groups) {
        const color = (material[materialIndex] ?? material[0]).color
        ids.fill(slot(color), start / 3, (start + count) / 3)
      }
      if (!groups.length) ids.fill(slot(material[0].color))
      return (j) => ids[j / 3]
    }
    const index = slot(material.color)
    return () => index
  }
  return { materialAt, palette, paint }
}

// Palette only. Do not replace the printer, nozzle, filament presets or
// temperatures of the receiving slicer with a made-up project profile.
export function slicerColors(slicer, palette, painted) {
  if (slicer === 'prusa') {
    // Prusa's legacy config reader walks backwards and skips the first line.
    const colors = palette.join(';')
    return {
      path: 'Metadata/Slic3r_PE.config',
      type: 'text/plain',
      config:
        '; IMPRETAM\n; extruder_colour = ' + colors + '\n; filament_colour = ' + colors + '\n',
      namespace: ' xmlns:slic3rpe="http://schemas.slic3r.org/3mf/2017/06"',
      version:
        '<metadata name="slic3rpe:Version3mf">1</metadata>' +
        (painted ? '<metadata name="slic3rpe:MmPaintingVersion">1</metadata>' : ''),
    }
  }
  if (slicer === 'bambu' || slicer === 'orca') {
    return {
      path: 'Metadata/project_settings.config',
      type: 'application/json',
      config: JSON.stringify({ filament_colour: palette }),
      namespace: ' xmlns:BambuStudio="http://schemas.bambulab.com/package/2021"',
      version: '<metadata name="BambuStudio:3mfVersion">1</metadata>',
    }
  }
}
