import { parseModelLink, downloadModel } from './model-link.js'

export function filesPage(link) {
  if (link.project !== 'Printables') return link.href
  const u = new URL(link.href)
  const root = u.pathname.match(/^\/(?:[\w-]+\/)?model\/\d+[^/]*/i)
  if (!root) return link.href
  u.pathname = root[0] + '/files'
  u.hash = ''
  return u.href
}

const ext = /\.(stl|3mf|obj|zip)$/i
const attr = (tag, name) => {
  const match = tag.match(new RegExp('\\s'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'))
  return (match?.[1] || match?.[2] || match?.[3] || '').replace(/&amp;|&#38;/gi,'&')
}

// Treat external HTML as text only. Do not create a page, load media or execute scripts.
export function publicFiles(link, html) {
  const allowed = link.project === 'MakerWorld'
    ? /(^|\.)(makerworld\.com|bblcdn\.com|bambulab\.com)$/
    : /(^|\.)(printables\.com|prusa3d\.com|prusaprinters\.org)$/
  const seen = new Map()
  function offer(href, title) {
    if (!href || typeof href !== 'string' || href.length > 8192 || seen.size >= 200) return
    try {
      const u = new URL(href,link.href)
      u.hash = ''
      const source = parseModelLink(u.href)
      if (u.port || !allowed.test(source.host) || seen.has(source.href) || source.project) return
      const name = (typeof title === 'string' && ext.test(title) ? title :
        decodeURIComponent(u.pathname.split('/').pop())).split(/[/\\]/).pop()
      const format = source.format || name.match(ext)?.[1].toLowerCase()
      if (!format || !name || name.length > 240 || !name.toLowerCase().endsWith('.'+format)) return
      seen.set(source.href, {
        name, format, href:source.href,
        async open(signal) {
          const blob = await downloadModel(source.href,signal,format)
          return new File([blob],name,{type:blob.type})
        },
      })
    } catch { /* Unrelated, malformed or non-public URL. */ }
  }
  function visit(o,depth) {
    if (!o || typeof o !== 'object' || depth > 16 || seen.size >= 200) return
    const name = o.fileName || o.filename || o.name
    offer(o.contentUrl || o.downloadUrl || o.fileUrl || (typeof name==='string' && ext.test(name) && o.url),name)
    for (const item of Object.values(o)) visit(item,depth+1)
  }
  for (const match of html.matchAll(/<script\b([^>]{0,1024})>([\s\S]*?)<\/script\s*>/gi)) {
    if (!/application\/(ld\+)?json|__NEXT_DATA__/i.test(match[1])) continue
    try { visit(JSON.parse(match[2]),0) } catch { /* Ignore unrelated scripts. */ }
  }
  const markup = html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'')
  for (const [tag] of markup.matchAll(/<a\s[^>]{1,12000}>/gi))
    offer(attr(tag,'href'),attr(tag,'download'))
  return [...seen.values()]
}

export async function projectFiles(link,signal) {
  if (!link.project) return []
  const response = await fetch(filesPage(link), {
    mode:'cors', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', redirect:'error', signal,
  })
  const reader = response.body?.getReader()
  if (!reader) return []
  const decode = new TextDecoder()
  let size = 0, text = ''
  try {
    if (!response.ok || !/text\/html/i.test(response.headers.get('content-type'))) return []
    while (true) {
      const {done,value} = await reader.read()
      signal.throwIfAborted()
      if (done) return publicFiles(link,text + decode.decode())
      if ((size += value.byteLength)>4000000) return []
      text += decode.decode(value,{stream:true})
    }
  } finally {
    await reader.cancel().catch(()=>{})
    reader.releaseLock()
  }
}
