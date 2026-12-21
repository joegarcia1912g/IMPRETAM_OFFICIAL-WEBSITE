// Un histograma polar describe la silueta y la luminosidad local sin conservar
// la foto. Centrarlo en la pieza y usar su radio RMS lo hace independiente del
// margen y la escala. Los 12 sectores se comparan en las 12 orientaciones.
const sectors = 12
const rings = 5
const cells = sectors * rings
const length = cells + 12
const turn = 2 * Math.PI
const clamp = x => Math.max(0, Math.min(1, x))

// Distribuir el peso entre los dos intervalos vecinos evita saltos en los bordes.
function distribute(bins, offset, count, position, weight) {
  const first = Math.floor(position)
  const fraction = position - first
  bins[offset + first % count] += weight * (1 - fraction)
  bins[offset + (first + 1) % count] += weight * fraction
}

function onWhite(rgba, i) {
  return 255 - (255 - rgba[i]) * rgba[i - i % 4 + 3] / 255
}

// Mediana por canal para tolerar sombras o piezas que tocan parte del marco.
function border(rgba, width, height) {
  const samples = [[], [], []]
  for (let y = 0; y < height; y++) {
    const step = y === 0 || y === height - 1 ? 1 : width - 1
    for (let x = 0; x < width; x += step) {
      const i = 4 * (y * width + x)
      for (let c = 0; c < 3; c++) samples[c].push(onWhite(rgba, i + c))
    }
  }
  return samples.map(values => values.sort((a, b) => a - b)[values.length >> 1])
}

// Los tubos translúcidos sobre blanco apenas se distinguen del fondo.
// Ajustar el umbral al percentil 99.5 evita que un píxel aislado lo determine.
function contrastScale(rgba, red, green, blue) {
  const counts = new Uint32Array(256)
  for (let i = 0; i < rgba.length; i += 4) {
    const contrast = Math.max(Math.abs(onWhite(rgba, i) - red),
      Math.abs(onWhite(rgba, i + 1) - green), Math.abs(onWhite(rgba, i + 2) - blue))
    counts[Math.round(contrast)]++
  }
  let remaining = rgba.length / 800
  for (let i = 255; i >= 0; i--) {
    remaining -= counts[i]
    if (remaining <= 0) return Math.max(12, Math.min(48, i * 0.8))
  }
}

// Entradas RGBA de canvas, preferentemente de 96 × 96 con margen blanco.
// Una imagen sin contraste suficiente no debe producir coincidencias.
export function signature(rgba, width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 ||
      rgba?.length !== width * height * 4) return ''
  const [red, green, blue] = border(rgba, width, height)
  const scale = contrastScale(rgba, red, green, blue)
  const mask = new Float32Array(width * height)
  const light = new Float32Array(mask.length)
  const stats = new Float64Array(12)
  let mass = 0, sx = 0, sy = 0, square = 0, axis = 0, cross = 0
  for (let p = 0; p < mask.length; p++) {
    const i = 4 * p
    const r = onWhite(rgba, i), g = onWhite(rgba, i + 1), b = onWhite(rgba, i + 2)
    const contrast = Math.max(Math.abs(r - red), Math.abs(g - green), Math.abs(b - blue))
    const weight = clamp((contrast / scale - 0.25) / 0.75)
    if (!weight) continue
    const x = p % width, y = Math.floor(p / width)
    mask[p] = weight
    mass += weight
    sx += weight * x
    sy += weight * y
    square += weight * (x * x + y * y)
    axis += weight * (x * x - y * y)
    cross += weight * x * y

    const luma = light[p] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    stats[1] += weight * luma
    distribute(stats, 2, 4, luma * 3, weight)
    const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255
    const hue = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b)
    distribute(stats, 6, 6, 6 * (hue / turn + 1), weight * chroma)
  }
  if (mass < Math.max(4, mask.length * 0.003)) return ''
  const cx = sx / mass, cy = sy / mass
  const variance = square / mass - cx * cx - cy * cy
  const radius = Math.sqrt(variance)
  // Eje principal de la pieza. Evita perder detalle en objetos alargados
  // rotados a ángulos intermedios entre dos sectores.
  const tilt = Math.atan2(2 * (cross / mass - cx * cy), axis / mass - cx * cx + cy * cy) / 2
  stats[0] = mass * clamp(mass / (turn * variance))

  const shape = new Float64Array(cells)
  const brightness = new Float64Array(cells)
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue
    const x = p % width - cx, y = Math.floor(p / width) - cy
    const angle = sectors * ((Math.atan2(y, x) - tilt) / turn + 1)
    const ring = Math.min(rings - 1, Math.sqrt(x * x + y * y) * 2 / radius)
    const lo = Math.floor(ring), hi = Math.ceil(ring)
    for (let j = lo; j <= hi; j++) {
      const weight = mask[p] * (1 - Math.abs(ring - j))
      distribute(shape, j * sectors, sectors, angle, weight)
      distribute(brightness, j * sectors, sectors, angle, weight * light[p])
    }
  }
  // Por celda, 5 bits de masa en raíz cuadrada y 3 de brillo. Los 12 bytes
  // finales codifican compacidad, brillo medio y distribuciones de luz y tono.
  const bytes = new Uint8Array(length)
  for (let i = 0; i < cells; i++) {
    if (!shape[i]) continue
    const amplitude = Math.min(31, Math.round(62 * Math.sqrt(shape[i] / mass)))
    bytes[i] = amplitude * 8 + Math.round(7 * brightness[i] / shape[i])
  }
  for (let i = 0; i < stats.length; i++) bytes[cells + i] = Math.round(255 * clamp(stats[i] / mass))
  return btoa(String.fromCharCode(...bytes))
}

function decode(value) {
  if (typeof value !== 'string' || value.length !== length * 4 / 3 || /[^A-Za-z0-9+/]/.test(value)) return
  const raw = atob(value)
  const bytes = new Uint8Array(length)
  for (let i = 0; i < length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

// Distancia de Hellinger entre las siluetas, con una penalización por brillo
// donde ambas se superponen. La orientación con menor diferencia es la elegida.
export function distance(first, second) {
  const a = decode(first), b = decode(second)
  if (!a || !b) return Infinity
  let massA = 0, massB = 0
  for (let i = 0; i < cells; i++) {
    massA += (a[i] >> 3) ** 2
    massB += (b[i] >> 3) ** 2
  }
  if (!massA || !massB) return Infinity
  let best = Infinity
  for (let shift = 0; shift < sectors; shift++) {
    let error = 0
    for (let i = 0; i < cells; i++) {
      const j = i + shift - (i % sectors + shift >= sectors ? sectors : 0)
      const x = a[i] >> 3, y = b[j] >> 3
      error += (x - y) ** 2 + x * y * (((a[i] & 7) - (b[j] & 7)) / 7) ** 2
      if (error >= best) break
    }
    best = Math.min(best, error)
  }
  const diff = i => Math.abs(a[cells + i] - b[cells + i]) / 255
  let light = 0, color = 0
  for (let i = 2; i < 6; i++) light += diff(i)
  for (let i = 6; i < 12; i++) color += diff(i)
  return 0.57 * Math.sqrt(best / (massA + massB)) + 0.10 * diff(0) + 0.10 * diff(1)
    + 0.05 * light + 0.13 * Math.min(1, color)
}
