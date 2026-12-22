import { readEntry } from './model-archive-zip.js'

export function invalid() {
  throw Error('El 3MF está incompleto o su geometría no es compatible.')
}

// Only elements and quoted attributes are needed. No text nodes, DTDs,
// external entities or URL requests. Decode progressively, even for huge XML.
export async function scan(file, entry, visit, geometry = false) {
  if (!entry) invalid()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const stack = []
  const attr = /\s+([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y
  let rest = ''
  function parse(text) {
    const xml = rest + text
    let i = 0
    rest = ''
    while (i < xml.length) {
      const start = xml.indexOf('<', i)
      if (start < 0) return
      const close = xml.startsWith('<!--', start)
        ? '-->'
        : xml.startsWith('<?', start)
          ? '?>'
          : xml.startsWith('<![CDATA[', start)
            ? ']]>'
            : '>'
      const end = xml.indexOf(close, start + 1)
      if (end === -1) {
        rest = xml.slice(start)
        if (rest.length > 65536) invalid()
        return
      }
      i = end + close.length
      if (close !== '>') continue
      if (end - start > 65536 || xml[start + 1] === '!') invalid()
      const raw = xml.slice(start + 1, end).trimEnd()
      if (raw[0] === '/') {
        const tag = stack.pop()
        if (!tag || tag.full !== raw.slice(1)) invalid()
        visit('/' + tag.name)
        continue
      }
      const full = raw.match(/^[\w.:-]+/)?.[0]
      if (!full || stack.length >= 48) invalid()
      const name = full.slice(full.lastIndexOf(':') + 1).toLowerCase()
      const empty = raw.endsWith('/')
      const attributes = Object.create(null)
      // Listing needs counts only, not millions of XYZ triples.
      if (geometry || (name !== 'vertex' && name !== 'triangle')) {
        const limit = raw.length - Number(empty)
        let p = full.length
        while (p < limit) {
          attr.lastIndex = p
          const m = attr.exec(raw)
          if (!m) {
            if (!raw.slice(p, limit).trim()) break
            invalid()
          }
          const key = m[1].slice(m[1].lastIndexOf(':') + 1).toLowerCase()
          attributes[key] = m[2] ?? m[3]
          p = attr.lastIndex
        }
      }
      visit(name, attributes, stack.at(-1)?.name)
      if (!empty) stack.push({ name, full })
      else if (name === 'object') visit('/object')
    }
  }
  await readEntry(file, entry, (bytes) => {
    for (let i = 0; i < bytes.length; i += 65536)
      parse(decoder.decode(bytes.subarray(i, i + 65536), { stream: true }))
  })
  parse(decoder.decode())
  if (rest || stack.length) invalid()
}
