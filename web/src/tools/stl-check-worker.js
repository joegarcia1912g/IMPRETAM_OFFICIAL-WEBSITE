import { inspectSTL } from './stl-analysis.js'
import { repairSTL } from './stl-repair.js'
import { slicer } from './stl-layers.js'

let binary, section, info, origin
self.onmessage = ({ data: { action, source, z, ticket } }) => {
  try {
    if (action === 'slice') {
      section ??= slicer(binary, origin, info.size[2])
      const edges = section(z)
      self.postMessage({ action, edges, ticket }, [edges.buffer])
      return
    }
    const result = action === 'repair' ? repairSTL(binary, info) : inspectSTL(source)
    binary = result.binary ?? source
    info = result.info
    origin = result.origin
    section = null
    // A Blob crosses the worker boundary by reference. Avoid cloning a large
    // repaired ArrayBuffer on the UI thread while retaining it for cuts.
    if (result.binary) result.binary = new Blob([result.binary], { type: 'model/stl' })
    self.postMessage({ ...result, action })
  } catch (error) {
    self.postMessage({ action, error: error.message, ticket })
  }
}
