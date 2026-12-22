import { modelByteLimit } from './model-link.js'

// Read only the first directory level for this visit. Ignore existing files,
// unrelated formats, unfinished browser downloads and unstable file sizes.
export async function followFolder(dir, signal, publish, delay = 1600) {
  const seen = new Map(), pending = new Map(), fresh = new Map()
  const until = Date.now()+10*60*1000
  let first = true
  const pause = () => new Promise(resolve => {
    function finish() {
      clearTimeout(timer)
      signal.removeEventListener('abort',finish)
      resolve()
    }
    const timer = setTimeout(finish,delay)
    signal.addEventListener('abort',finish,{once:true})
  })
  while (Date.now() < until) {
    signal.throwIfAborted()
    let count = 0
    for await (const entry of dir.values()) {
      signal.throwIfAborted()
      if (++count > 800) throw Error('Usa una carpeta pequeña, solo para estos modelos.')
      if (entry.kind !== 'file' || !modelByteLimit(entry.name)) continue
      let file
      try {file = await entry.getFile()} catch {continue}
      signal.throwIfAborted()
      const key = file.lastModified+'-'+file.size
      if (first) seen.set(file.name,key)
      if (!file.size || seen.get(file.name)===key) continue
      if (pending.get(file.name) !== key) {
        pending.set(file.name,key)
        continue
      }
      seen.set(file.name,key)
      pending.delete(file.name)
      fresh.set(file.name,file)
      publish([...fresh.values()])
      if (fresh.size>=100) return
    }
    first = false
    signal.throwIfAborted()
    await pause()
  }
}
