import { processArchive } from './model-archive-core.js'

self.onmessage = async ({ data: { file, selection } }) => {
  try {
    self.postMessage({ result: await processArchive(file, selection) })
  } catch (error) {
    self.postMessage({ error: error?.message || 'No se pudo abrir el archivo.' })
  }
}
