import { stlPreview } from './stl-preview.js'

self.onmessage = async ({ data: { file, faces, lowPower } }) => {
  try {
    const result = await stlPreview(file, faces, lowPower, progress => self.postMessage({ progress }))
    self.postMessage(result, [result.position.buffer, result.index.buffer])
  } catch (error) {
    self.postMessage({ error: error.message || 'No se pudo leer la malla.' })
  }
}
