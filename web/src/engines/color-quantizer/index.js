// Adapted from ArkDouglas/img2keychain, js/color-quantizer.js, MIT.
// aa57444a836d0d861e6f2d1b70ea2130ff02d6d5, Copyright (c) 2025.
// See third-party/licenses/img2keychain.txt and docs/engines/audit-images.md.
// Weighted median cut on opaque pixels. Use offsets and histograms instead of
// allocating one array per pixel, and keep transparency outside the palette.

function describe(rgba, offsets, start, end) {
  const squares = [0, 0, 0]
  const sums = [0, 0, 0]
  for (let n = start; n < end; n++) {
    const offset = offsets[n]
    for (let channel = 0; channel < 3; channel++) {
      const value = rgba[offset + channel]
      squares[channel] += value * value
      sums[channel] += value
    }
  }
  const count = end - start
  // A few antialiased pixels can widen the range more than two full
  // faces of a logo. Prioritize the largest total squared color error.
  const errors = squares.map((sum, i) => sum - sums[i] ** 2 / count)
  const score = Math.max(...errors)
  const hex = sums
    .map((sum) =>
      Math.round(sum / count)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
  return {
    start,
    end,
    count,
    channel: errors.indexOf(score),
    score,
    hex: '#' + hex,
  }
}

// Choose the nearest actual boundary to the median so identical colors never split.
function partition(rgba, offsets, { start, end, count, channel }) {
  const histogram = new Uint32Array(256)
  for (let n = start; n < end; n++) histogram[rgba[offsets[n] + channel]]++
  let threshold = 0
  let below = 0
  let distance = count
  for (let value = 0; value < histogram.length; value++) {
    below += histogram[value]
    const gap = Math.abs(count - 2 * below)
    if (gap < distance) {
      threshold = value
      distance = gap
    }
    if (2 * below >= count) break
  }
  let cut = start
  for (let n = start; n < end; n++) {
    const offset = offsets[n]
    if (rgba[offset + channel] <= threshold) {
      offsets[n] = offsets[cut]
      offsets[cut++] = offset
    }
  }
  return cut
}

/**
 * @param {Uint8ClampedArray} rgba Interleaved sRGB pixels, e.g. ImageData.data.
 * @param {number} maxColors Integer, bounded to one through four.
 * @returns {{palette: string[], indices: Uint8Array}} Index 255 means transparent.
 */
export function quantize(rgba, maxColors = 4) {
  if (!(rgba instanceof Uint8ClampedArray) || rgba.length % 4)
    throw new TypeError('Se requiere un arreglo RGBA de cuatro canales por píxel.')
  if (!Number.isInteger(maxColors)) throw new TypeError('El máximo de colores debe ser entero.')
  const limit = Math.min(4, Math.max(1, maxColors))
  const indices = new Uint8Array(rgba.length / 4).fill(255)
  const offsets = new Uint32Array(indices.length)
  let count = 0
  for (let offset = 0; offset < rgba.length; offset += 4)
    if (rgba[offset + 3] >= 128) offsets[count++] = offset
  if (!count) return { palette: [], indices }

  const buckets = [describe(rgba, offsets, 0, count)]
  while (buckets.length < limit) {
    const best = buckets.reduce((prev, next) => (next.score > prev.score ? next : prev))
    if (!best.score) break
    const cut = partition(rgba, offsets, best)
    buckets.splice(
      buckets.indexOf(best),
      1,
      describe(rgba, offsets, best.start, cut),
      describe(rgba, offsets, cut, best.end),
    )
  }

  buckets.sort((a, b) => b.count - a.count)
  for (const [index, { start, end }] of buckets.entries())
    for (let n = start; n < end; n++) indices[offsets[n] / 4] = index
  return { palette: buckets.map((bucket) => bucket.hex), indices }
}
