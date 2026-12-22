import { directory } from './model-archive-zip.js'

export function modelByteLimit(name) {
  if (/\.stl$/i.test(name)) return 160000000
  if (/\.3mf$/i.test(name)) return 80000000
  if (/\.zip$/i.test(name)) return 180000000
  if (/\.obj$/i.test(name)) return 24000000
  return 0
}

// An extension in a query or fragment is not enough to identify a file.
export function parseModelLink(input) {
  const text = input.trim()
  const invalid = Error('Pega un enlace HTTPS público, sin usuario ni contraseña.')
  if (!/^https:\/\/[^/]/i.test(text) || /[\\\p{Cc}]/u.test(text)) throw invalid
  let url, filename
  try {
    url = new URL(text)
    filename = decodeURIComponent(url.pathname.split('/').pop())
  } catch {
    throw invalid
  }
  const host = url.hostname.replace(/\.$/, '')
  if (
    url.username || url.password || !host.includes('.') ||
    /(^|\.)(localhost|local|internal|lan|home\.arpa)$/.test(host) ||
    /^[\d.]+$/.test(host) || host.startsWith('[')
  ) throw invalid
  const format = filename.match(/\.(stl|3mf|obj|zip)$/i)?.[1].toLowerCase()
  let project
  if (!format && !url.port) {
    if (/^(www\.)?makerworld\.com$/.test(host) && /^\/(?:[\w-]+\/)?models\/\d+/i.test(url.pathname)) project = 'MakerWorld'
    if (/^(www\.)?printables\.com$/.test(host) && /^\/(?:[\w-]+\/)?model\/\d+/i.test(url.pathname)) project = 'Printables'
  }
  return { href: url.href, host, format, project }
}

// Check the actual payload before navigating. The editor still performs the
// complete geometry checks, including 3MF expansion limits and item selection.
function hasModel(data, format) {
  if (format === 'stl') {
    if (data.length < 84) return false
    const count = new DataView(data.buffer).getUint32(80, true)
    if (count > 0 && 84 + count * 50 === data.length) return count <= 3000000
    if (data.length > 32000000) return false
    const text = new TextDecoder().decode(data)
    return /^\s{0,4}solid\b/.test(text) && /\bfacet\s+normal\s/.test(text) &&
      /\bvertex\s/.test(text) && /\bendfacet\b/.test(text) && /\bendsolid\b/.test(text)
  }
  const text = new TextDecoder().decode(data)
  if (/^\s*</.test(text) || !/^[ \t]*f[ \t]+[+-]?\d/m.test(text)) return false
  const vertex = /^[ \t]*v[ \t]+[+\-.\d]/gm
  return vertex.test(text) && vertex.test(text) && vertex.test(text)
}

async function readFile(response, format, signal) {
  const name = 'modelo.' + format
  const limit = modelByteLimit(name)
  const tooLarge = Error('El archivo supera el límite de ' + limit / 1e6 + ' MB para ' + format.toUpperCase() + '.')
  const invalid = Error('El enlace no devolvió un archivo ' + format.toUpperCase() + ' válido.')
  const tooDense = Error('El STL supera los 3 millones de triángulos.')
  if (!response.body) throw invalid
  const reader = response.body.getReader()
  const cancel = () => reader.cancel().catch(() => {})
  signal.addEventListener('abort', cancel, { once: true })
  try {
    signal.throwIfAborted()
    if (!response.ok || response.redirected || /html|json/i.test(response.headers.get('content-type'))) throw invalid
    if (Number(response.headers.get('content-length')) > limit) throw tooLarge
    const chunks = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      signal.throwIfAborted()
      if (done) break
      if ((size += value.byteLength) > limit) throw tooLarge
      chunks.push(value)
    }
    if (!size) throw invalid
    // Keep the URL, original path and any signed query out of saved projects.
    const file = new File(chunks, name, { type: 'model/' + format })
    chunks.length = 0
    if (format === '3mf' || format === 'zip') {
      const entries = await directory(file).catch(() => null)
      signal.throwIfAborted()
      const accepts = format === 'zip' ? /\.(3mf|obj|stl)$/i : /\.model$/i
      if (!entries || ![...entries.values()].some(entry => accepts.test(entry.name) &&
        entry.bytes > 0 && !entry.encrypted)) throw invalid
      return file
    }
    if (format === 'stl' && size >= 84) {
      const count = new DataView(await file.slice(80,84).arrayBuffer()).getUint32(0,true)
      signal.throwIfAborted()
      if (count > 3000000 && 84+count*50 === size)
        throw tooDense
      if (count && 84+count*50 === size) return file
      if (size > 32000000) throw invalid
    }
    const data = new Uint8Array(await file.arrayBuffer())
    signal.throwIfAborted()
    if (!hasModel(data, format)) throw invalid
    return file
  } catch (error) {
    cancel()
    signal.throwIfAborted()
    if (error === invalid || error === tooLarge || error === tooDense) throw error
    throw Error('No se pudo completar la descarga.', { cause: error })
  } finally {
    signal.removeEventListener('abort', cancel)
    reader.releaseLock()
  }
}

export async function downloadModel(input, signal, advertisedFormat) {
  const link = parseModelLink(input)
  const href = link.href, format = link.format || advertisedFormat
  if (!['stl','3mf','obj','zip'].includes(format)) throw Error('Usa un enlace que termine en .stl, .3mf, .zip o .obj.')
  signal.throwIfAborted()
  let response
  try {
    response = await fetch(href, {
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'error',
      signal,
    })
  } catch {
    signal.throwIfAborted()
    throw Error('El sitio no permitió la descarga directa o no se pudo conectar.')
  }
  return readFile(response, format, signal)
}
