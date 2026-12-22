import Module from 'manifold-3d'
import wasmURL from 'manifold-3d/manifold.wasm?url'
import { generateKit } from './engine.js'

// One calculation per worker so cancelling a complex boolean frees the WASM heap.
self.onmessage = async ({ data }) => {
  try {
    const response = await fetch(wasmURL)
    if (!response.ok) throw Error('No se pudo cargar el motor de Kit Card.')
    const M = await Module({wasmBinary:new Uint8Array(await response.arrayBuffer())})
    M.setup()
    const result = generateKit(M,data.params,data.file)
    const meshes = [result.frame,result.single,result.sample,...result.parts.flatMap(part=>[...part.parts,part.whole])]
    self.postMessage(result,meshes.flatMap(m=>[m.pos.buffer,m.ix.buffer]))
  } catch(e) {
    self.postMessage({error:e?.message || 'No se pudo dividir la pieza. Prueba otra orientación.'})
  }
}
