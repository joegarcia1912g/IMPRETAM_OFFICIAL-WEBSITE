// The worker lives for one operation. Holding an option keeps the compressed
// File and a short description of its placements, never the extracted meshes.
async function run(file, selection, signal) {
  signal?.throwIfAborted()
  if (typeof Worker === 'undefined') {
    const { processArchive } = await import('./model-archive-core.js')
    signal?.throwIfAborted()
    const result = await processArchive(file, selection)
    signal?.throwIfAborted()
    return result
  }
  const { default: ArchiveWorker } = await import('./model-archive-worker.js?worker')
  signal?.throwIfAborted()
  const worker = new ArchiveWorker()
  let abort, timeout
  try {
    return await new Promise((resolve, reject) => {
      abort = () => reject(signal.reason)
      signal?.addEventListener('abort', abort, { once: true })
      timeout = setTimeout(() => reject(Error('El archivo tardó demasiado en abrirse.')), 120000)
      worker.onerror = worker.onmessageerror = () =>
        reject(Error('No se pudo procesar el archivo en este navegador.'))
      worker.onmessage = ({ data }) =>
        data.error ? reject(Error(data.error)) : resolve(data.result)
      worker.postMessage({ file, selection })
    })
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
    worker.terminate()
  }
}

// ZIP options open the original file (including any 3MF, for the color viewer).
// 3MF options open a binary STL in millimeters. Only direct build instances
// carry their original zero-based buildItem. -1 represents the entire build.
export async function listModelArchive(file, signal) {
  const limit = /\.3mf$/i.test(file.name) ? 80 : /\.zip$/i.test(file.name) ? 180 : 0
  if (!limit) throw Error('Selecciona un ZIP o 3MF.')
  if (file.size > limit * 1e6) throw Error('El archivo supera los ' + limit + ' MB.')
  const options = await run(file, undefined, signal)
  return options.map(({ selection, ...data }) => ({
    ...data,
    open: (signal) => run(file, selection, signal),
  }))
}
