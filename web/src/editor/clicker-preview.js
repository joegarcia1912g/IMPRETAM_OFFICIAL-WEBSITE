import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'

// Illustrative hardware is deliberately confined to the display copy.
// Only the unmodified, flat print layout is passed to quote, files and batches.
export function clickerPreview(model, params, mode) {
  const display = new Group()
  const keys = []
  const size = new Box3().setFromObject(model).getSize(new Vector3()).toArray()
  const print = mode === 'print'
  const apart = mode === 'parts'
  const color = (value) => new MeshStandardMaterial({ color: value, roughness: 0.5 })
  const shell = color('#303748'),
    collar = color('#4a5362'),
    stem = color('#ef6058')
  function box(parent, material, x, y, z, w, d, h) {
    const mesh = new Mesh(new BoxGeometry(w, d, h), material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
  }
  for (const [i, piece] of model.children.entries()) {
    const mesh = new Mesh(piece.geometry.clone(), piece.material.clone())
    mesh.name = piece.name
    display.add(mesh)
    if (print) continue
    const center = new Box3().setFromObject(piece).getCenter(new Vector3())
    mesh.rotation.x = Math.PI
    mesh.position.y = center.y
    if (i === 0) {
      mesh.position.z = params.alto
      continue
    }
    const x = center.x
    const top = params.alto + (apart ? 9 : 0)
    const hardware = new Group()
    hardware.name = 'Interruptor de referencia'
    display.add(hardware)
    box(hardware, shell, x, 0, top - 2.8, 13.8, 13.8, 5.6)
    box(hardware, collar, x, 0, top + 0.5, 15.5, 15.5, 1)
    box(hardware, shell, x, 0, top + 1.5, 12.5, 12.5, 1)
    box(hardware, stem, x, 0, top + 2.6, 5.5, 5.5, 1.2)
    box(hardware, stem, x, 0, top + 5.2, 4, 1.3, 4)
    box(hardware, stem, x, 0, top + 5.2, 1.1, 4, 4)
    mesh.position.z = top + 7.2 + params.grosor + (apart ? 7 : 0)
    keys.push({ mesh, rest: mesh.position.z })
  }
  return { display, size, keys }
}
