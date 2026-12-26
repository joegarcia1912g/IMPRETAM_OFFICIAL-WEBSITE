import {
  Box3,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  Mesh,
  MeshMatcapMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three'

// A strip of studio lights, sampled by the view-space normal as the key turns.
function silver() {
  const lights = [38, 144, 241, 125, 49, 35, 112, 223, 253, 73, 26, 59, 143, 214, 255, 251, 148, 61]
  const pixels = Uint8Array.from(lights.flatMap((v) => [v, v, v, 255]))
  const matcap = new DataTexture(pixels, 1, lights.length)
  matcap.colorSpace = SRGBColorSpace
  matcap.magFilter = matcap.minFilter = LinearFilter
  matcap.needsUpdate = true
  return new MeshMatcapMaterial({ color: 0xeff3ff, matcap, vertexColors: true })
}

// Preview accessory only. The editor builds the printable model separately.
export function addKeyRing(model, { aro = 'izquierda', orificio = 4.5, espesor = 3 } = {}) {
  const box = new Box3().setFromObject(model)
  const size =
    box
      .getSize(new Vector3())
      .toArray()
      .map((n) => +n.toFixed(1))
      .join(' × ') + ' mm'
  if (aro !== 'izquierda') return size
  const hole = orificio / 2
  const x = box.min.x + hole + 2.2
  const radius = 9.5
  const wire = Math.min(0.62, hole * 0.27)
  const geo = new TorusGeometry(radius, wire, 16, 160, 4 * Math.PI)
  const { position, normal, uv } = geo.attributes
  const colors = []
  // Wind two turns, darkening the narrow gap between adjacent strands.
  for (let i = 0; i < position.count; i++) {
    const turn = uv.getX(i) - 0.5
    position.setZ(i, position.getZ(i) + turn * 4.1 * wire)
    const shade = 1 - 0.88 * Math.max(0, -Math.sign(turn) * normal.getZ(i)) ** 3
    colors.push(shade, shade, shade)
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  // Place the split opposite the eyelet and steepen the angle on thicker bases.
  geo.rotateZ(Math.PI).translate(-radius, 0, 0)
  geo.rotateX(Math.atan2(espesor, hole * 0.48)).rotateZ(-0.72)
  const ring = new Mesh(geo, silver())
  ring.position.set(x, 0, espesor / 2)
  ring.name = 'Argolla'
  model.add(ring)
  return size
}
