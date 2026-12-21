import { BufferGeometry, BufferAttribute } from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import Motor from '../flex/worker.js?worker&inline'

// Keep the permissive STL viewer for surface-only files, too. The Flexi
// engine does its own solid validation before creating any hinges.
export async function readGeometry(file) {
  const stl = /\.stl$/i.test(file.name)
  if (!/\.(stl|3mf|obj)$/i.test(file.name) || file.size > (stl ? 32000000 : 24000000))
    throw Error('Usa un STL de hasta 32 MB o un 3MF u OBJ de hasta 24 MB.')
  const raw = await file.arrayBuffer()
  if (stl) {
    if (raw.byteLength < 84) throw Error('El STL está incompleto.')
    const n = new DataView(raw).getUint32(80, true)
    if (n * 50 + 84 > raw.byteLength && !/^\s*solid/i.test(new TextDecoder().decode(raw.slice(0, 120))))
      throw Error('El STL está incompleto.')
    try {
      return new STLLoader().parse(raw)
    } catch {
      throw Error('No pudimos leer el archivo STL.')
    }
  }
  const reader = new Motor()
  let timer
  try {
    const result = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(Error('Prueba con una malla más sencilla.')), 60000)
      reader.onerror = () => reject(Error('No se pudo procesar el modelo.'))
      reader.onmessage = (e) => (e.data.error ? reject(Error(e.data.error)) : resolve(e.data))
      reader.postMessage(
        {
          params: {
            filename: file.name,
            raw: true,
            body: -1,
            positions: [],
            mode: 'joints',
            axis: 'x',
            scale: 100,
          },
          file: raw,
        },
        [raw],
      )
    })
    const count = result.meshes.reduce((n, m) => n + m.ix.length, 0)
    const arr = new Float32Array(count * 3)
    let offset = 0
    for (const { pos, ix } of result.meshes)
      for (const k of ix) {
        arr[offset++] = pos[3 * k]
        arr[offset++] = pos[3 * k + 1]
        arr[offset++] = pos[3 * k + 2]
      }
    return new BufferGeometry().setAttribute('position', new BufferAttribute(arr, 3))
  } finally {
    clearTimeout(timer)
    reader.terminate()
  }
}
let queued
export function queueModel(file) {
  queued = file
}
export function takeQueuedModel() {
  const f = queued
  queued = undefined
  return f
}
