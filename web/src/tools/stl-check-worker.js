import { inspectSTL } from './stl-analysis.js'
import { repairSTL } from './stl-repair.js'
import { slicer } from './stl-layers.js'

let binary, section
self.onmessage = ({ data: { action, source, z, ticket } }) => {
  try {
    if (action === 'slice') {
      section ??= slicer(binary)
      const edges = section(z)
      self.postMessage({ action, edges, ticket }, [edges.buffer])
      return
    }
    const result = action === 'repair' ? repairSTL(binary) : inspectSTL(source)
    binary = result.binary ?? source
    section = null
    self.postMessage({ ...result, action })
  } catch (error) {
    self.postMessage({ action, error: error.message, ticket })
  }
}
