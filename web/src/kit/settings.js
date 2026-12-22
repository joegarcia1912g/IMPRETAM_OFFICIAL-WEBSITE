export const designs = { tiburon: 'Tiburón', avion: 'Avión', dino: 'Dinosaurio' }
export const palettes = [
  ['#173451', '#10a8aa', '#fff0cb', '#fc7945'],
  ['#271e49', '#8751ed', '#ffcf55', '#e96ba4'],
  ['#202c2c', '#518965', '#e7e6b1', '#daa155'],
]
export const axes = ['Largo X · alto Z', 'Largo Y · alto Z', 'Largo X · alto Y', 'Largo Z · alto Y', 'Largo Y · alto X', 'Largo Z · alto X']
export const fields = {
  count: ['Piezas del kit', 3, 12, 1, ''],
  length: ['Largo del objeto', 75, 280, 1, 'mm'],
  gauge: ['Espesor', 1.2, 3.2, 0.2, 'mm'],
  gap: ['Holgura total', 0, 0.6, 0.05, 'mm'],
  bridge: ['Ancho del puente', 0.6, 1.6, 0.1, 'mm'],
  bedX: ['Ancho de cama', 80, 600, 1, 'mm'],
  bedY: ['Fondo de cama', 80, 600, 1, 'mm'],
  margin: ['Margen por lado', 0, 20, 1, 'mm'],
}
export function defaults() {
  return { preset: 'tiburon', axis: -1, body: 0, count: 6, length: 140, gauge: 1.8,
    gap: 0.2, bridge: 0.8, bedX: 180, bedY: 180, margin: 4,
    palette: [...palettes[0]], paint: {}, rail: 0 }
}
export function validate(input) {
  const p = defaults()
  if (!input || typeof input !== 'object') throw Error('Proyecto de Kit Card inválido.')
  for (const [key,[label,min,max,step]] of Object.entries(fields)) {
    const n = input[key]
    const ticks = (n-min)/step
    if (!Number.isFinite(n) || n < min || n > max || Math.abs(Math.round(ticks)-ticks) > 0.00001)
      throw Error('Revisa «' + label + '».')
    p[key] = n
  }
  if (!Object.hasOwn(designs,input.preset) && input.preset !== 'archivo')
    throw Error('Elige un diseño o abre un objeto 3D.')
  p.preset = input.preset
  for (const [key, min, max] of [['axis', -1, 5], ['body',0,399], ['rail',0,3]]) {
    const value = input[key]
    if (!Number.isInteger(value) || value < min || value > max) throw Error('Ajuste del kit fuera de rango.')
    p[key] = value
  }
  if (!Array.isArray(input.palette) || input.palette.length !== 4 ||
    !input.palette.every(c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)))
    throw Error('Elige cuatro filamentos válidos.')
  p.palette = input.palette.map(c => c.toLowerCase())
  for (const [id, pair] of Object.entries(input.paint || {})) {
    if (!/^(?:[0-9]|1[01])$/.test(id) || !Array.isArray(pair) || pair.length !== 2 ||
      !pair.every(k => Number.isInteger(k) && k >= 0 && k < 4))
      throw Error('El kit admite solo cuatro colores por capa.')
    p.paint[id] = [...pair]
  }
  return p
}
export function tones(p, id) {
  if (p.paint[id]) return p.paint[id]
  if (!id) return p.preset === 'avion' ? [3, 2] : [1, 2]
  return id % 3 === 1 ? [3, 2] : id % 3 === 2 ? [1, 2] : [1, 0]
}
export const round = n => +n.toFixed(2)
export function bedCheck(p, w, h) {
  const x = p.bedX - 2*p.margin, y = p.bedY - 2*p.margin
  const normal = Math.min(x / w, y / h)
  const turned = Math.min(x / h, y / w)
  const rotate = normal < 1 && turned > normal
  const factor = Math.max(normal,turned)
  return { fits: factor >= 1 - 1e-8, rotate, factor, size: rotate ? [h,w] : [w,h] }
}
