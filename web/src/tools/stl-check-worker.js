import { inspectSTL } from './stl-analysis.js'

self.onmessage = ({ data }) => {
  try {
    const result = inspectSTL(data)
    self.postMessage(result, result.binary ? [result.binary] : [])
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
