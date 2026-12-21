// Original five-column glyphs. One mask per row, from top to bottom.
// The most significant of the five bits is the left edge in the top view.
const letters = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  J: [15, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  Ñ: [10, 20, 0, 17, 25, 21, 19],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 20, 4, 4, 4, 31],
  2: [14, 17, 1, 2, 4, 8, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 16, 30, 1, 1, 30],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
}

const symbols = {
  liso: null,
  corazon: [0, 10, 31, 31, 14, 4, 0],
  estrella: [4, 4, 31, 14, 14, 27, 17],
  puntos: [17, 0, 0, 4, 0, 0, 17],
}

export function normalizeName(text) {
  if (typeof text !== 'string' || text.length > 8 || /[^a-zA-Z0-9 áéíóúüñÁÉÍÓÚÜÑ]/.test(text))
    throw Error('Escribe hasta ocho letras, números o espacios para el grabado.')
  return text
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0301\u0308]/g, '')
    .normalize('NFC')
}

export function markBlocks(
  { lado, separacion, texto = '', patron = 'liso', profundidad = 0.6 },
  box,
) {
  const label = normalizeName(texto)
  const cuts = []
  const pitch = lado + separacion
  // The flat face starts 2 mm in from the chamfer. The upper hinge sockets
  // extend at most 8.55 mm into either row. Leave a border on both sides.
  const offset = (2 + lado - 8.6) / 2
  const unit = Math.min(1.8, (lado - 12.6) / 7)
  // A small overlap joins diagonal strokes without point-only contacts.
  const pad = 0.14 * unit
  for (let n = 0; n < 8; n++) {
    const glyph = letters[label[n]] || symbols[patron]
    if (!glyph) continue
    const cx = (n % 4) * pitch + lado / 2
    const cy = n < 4 ? pitch + lado - offset : offset
    for (const [row, bits] of glyph.entries()) {
      // Merge adjacent cells in each scanline to reduce boolean operations.
      for (let col = 0; col < 5;) {
        if (!(bits & (16 >> col))) {
          col++
          continue
        }
        const start = col
        while (col < 5 && bits & (16 >> col)) col++
        cuts.push(
          box(
            [cx + (start - 2.5) * unit - pad, cy + (2.5 - row) * unit - pad, lado - profundidad],
            [(col - start) * unit + pad * 2, unit + pad * 2, profundidad + 0.1],
          ),
        )
      }
    }
  }
  return cuts
}
