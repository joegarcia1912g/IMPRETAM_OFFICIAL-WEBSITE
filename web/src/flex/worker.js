import Module from 'manifold-3d'
import wasmURL from 'manifold-3d/manifold.wasm?url'
import { generate } from './engine.js'

self.onmessage = async ({ data: { params, file } }) => {
  try {
    const buffer = await (await fetch(wasmURL)).arrayBuffer()
    const M = await Module({ wasmBinary: new Uint8Array(buffer) })
    M.setup()
    const result = generate(M, params, file)
    self.postMessage(
      result,
      result.meshes.flatMap((m) => [m.pos.buffer, m.ix.buffer]),
    )
  } catch (e) {
    if (e?.buildItems) {
      self.postMessage({ buildItems: e.buildItems, file }, [file])
      return
    }
    self.postMessage({
      error: e?.message || 'El modelo no se puede dividir. Prueba otra orientación o menos uniones.',
    })
  }
}
