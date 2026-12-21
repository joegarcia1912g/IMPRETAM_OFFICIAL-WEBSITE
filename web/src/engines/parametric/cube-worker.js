import Module from 'manifold-3d'
import wasmURL from 'manifold-3d/manifold.wasm?url'
import { buildCube } from './cube.js'

self.onmessage = async ({ data }) => {
  try {
    const response = await fetch(wasmURL)
    if (!response.ok) throw Error('No pudimos abrir el motor de geometría.')
    const M = await Module({ wasmBinary: new Uint8Array(await response.arrayBuffer()) })
    M.setup()
    const { blocks, links } = buildCube(M, data)
    self.postMessage({ blocks, links }, [
      blocks.pos.buffer,
      blocks.ix.buffer,
      links.pos.buffer,
      links.ix.buffer,
    ])
  } catch (error) {
    self.postMessage({ error: error.message || 'No se pudo calcular el cubo.' })
  }
}
