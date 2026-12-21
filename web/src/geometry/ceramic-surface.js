// Periodic inward displacement shared by the two vase profiles and their swatches.
// All functions return [0, 1]. The same displacement on both skins keeps the
// radial wall constant, including across the seam at 2π.
const TAU = Math.PI * 2
const triangle = (x) => 2 * Math.abs(x - Math.round(x))

export const surfaceField = (value) => ({
  key: 'acabado',
  label: 'Patrón',
  type: 'select',
  value,
  options: [
    { value: 'petalos', label: 'Pétalos' },
    { value: 'pliegues', label: 'Pliegues' },
    { value: 'rombos', label: 'Diamante' },
    { value: 'olas', label: 'Ondas' },
    { value: 'espiga', label: 'Espiga' },
    { value: 'liso', label: 'Liso' },
  ],
})

export function surfaceDepth(pattern, angle, level, count) {
  const turns = (angle * count) / TAU
  const bands = (level - 1 / 3) * 6
  switch (pattern) {
    case 'petalos':
      return (0.5 - 0.5 * Math.cos(angle * count)) ** 1.4
    case 'pliegues':
      return triangle(turns)
    case 'rombos':
      return Math.max(triangle(turns + bands), triangle(turns - bands))
    case 'olas':
      return (
        0.5 -
        0.5 *
          Math.cos(TAU * (bands * 2 + 0.45 * Math.sin(angle * Math.max(2, Math.round(count / 4)))))
      )
    case 'espiga':
      return triangle(turns + 0.85 * triangle(bands * 0.5)) ** 2
    default:
      return 0
  }
}
