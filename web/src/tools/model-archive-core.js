import { directory, readEntry } from './model-archive-zip.js'
import { list3MF, extract3MF } from './model-archive-3mf.js'

const maxBytes = new Map([
  ['stl', 160e6],
  ['3mf', 80e6],
  ['obj', 24e6],
])

export async function processArchive(file, selection) {
  const entries = await directory(file)
  if (/\.3mf$/i.test(file.name)) {
    return selection ? extract3MF(file, entries, selection) : list3MF(file, entries)
  }
  const options = []
  let oversized = false
  for (const { name, bytes, key, encrypted, method } of entries.values()) {
    if (!bytes || encrypted || ![0, 8].includes(method) || /(^|\/)(__macosx\/|\._)/i.test(key))
      continue
    const format = key.match(/\.(stl|obj|3mf)$/)?.[1]
    if (!format) continue
    if (bytes > maxBytes.get(format)) {
      oversized = true
      continue
    }
    options.push({ name, format, bytes, selection: key })
  }
  if (!options.length)
    throw Error(
      oversized
        ? 'Los modelos superan el límite de 160 MB en STL, 80 MB en 3MF o 24 MB en OBJ.'
        : 'No se encontraron archivos STL, 3MF u OBJ compatibles en el ZIP.',
    )
  if (!selection) return options
  const option = options.find((item) => item.selection === selection)
  if (!option) throw Error('El archivo seleccionado ya no está en el ZIP.')
  const { bytes, name, format } = option
  const data = new Uint8Array(bytes)
  let cursor = 0
  await readEntry(file, entries.get(selection), (part) => {
    data.set(part, cursor)
    cursor += part.length
  })
  if (format === 'stl' && bytes >= 84) {
    const triangles = new DataView(data.buffer).getUint32(80, true)
    const ascii = /^(\uFEFF)?\s*solid\b/i.test(new TextDecoder().decode(data.subarray(0, 80)))
    if ((84 + 50 * triangles === bytes || !ascii) && triangles > 3e6)
      throw Error('El STL supera los 3 millones de triángulos.')
  }
  return new File([data], name.split('/').pop(), { type: 'model/' + format })
}
