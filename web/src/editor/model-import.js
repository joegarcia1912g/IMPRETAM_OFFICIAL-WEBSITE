import { modal } from '../shared/common.js'
import { Box3, BufferGeometry, BufferAttribute, Vector3 } from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import Motor from '../flex/worker.js?worker'
import Preview from './stl-preview.worker.js?worker'
import { previewFaces, stlQuoteFaces } from './stl-preview.js'

async function lightweight(file, faces, { signal, lowPower, progress }) {
  signal?.throwIfAborted()
  const worker = new Preview()
  let cancel
  try {
    const data = await new Promise((resolve, reject) => {
      cancel = () => reject(Error('Importación cancelada.'))
      signal?.addEventListener('abort', cancel, { once: true })
      worker.onerror = () => reject(Error('No se pudo preparar la vista ligera del STL.'))
      worker.onmessage = ({ data }) => {
        if (data.progress != null) progress?.(data.progress)
        else if (data.error) reject(Error(data.error))
        else resolve(data)
      }
      worker.postMessage({ file, faces, lowPower })
    })
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(data.position, 3))
    geo.setIndex(new BufferAttribute(data.index, 1))
    geo.computeVertexNormals()
    // The decimated surface can omit extrema. Frame and measure the original.
    geo.boundingBox = new Box3().setFromCenterAndSize(new Vector3(), new Vector3(...data.size))
    geo.userData.previewFaces = faces
    return geo
  } finally {
    signal?.removeEventListener('abort', cancel)
    worker.terminate()
  }
}

// Keep the permissive STL viewer for surface-only files, too. The Flexi
// engine does its own solid validation before creating any hinges.
export async function readGeometry(file, buildItem = 'ask', active = () => true, options = {}) {
  const stl = /\.stl$/i.test(file.name)
  if (!stl && (!/\.(3mf|obj)$/i.test(file.name) || file.size > 24000000))
    throw Error('Usa un STL binario de hasta 160 MB, un STL ASCII de hasta 32 MB o un 3MF u OBJ de hasta 24 MB.')
  if (stl) {
    const faces = await previewFaces(file)
    if (!active()) throw Error('Importación cancelada.')
    if (faces) return lightweight(file, faces, options)
  }
  const raw = await file.arrayBuffer()
  if (stl) {
    let geometry
    try {
      geometry = new STLLoader().parse(raw)
    } catch {
      throw Error('No pudimos leer el archivo STL.')
    }
    if (geometry.attributes.position.count > stlQuoteFaces * 3)
      throw Error('Para más de 600 000 triángulos, exporta el STL en binario.')
    geometry.userData.painted = !!geometry.hasColors
    return geometry
  }
  const reader = new Motor()
  let timer
  try {
    const process = (buffer) => new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(Error('Prueba con una malla más sencilla.')), 120000)
      reader.onerror = () => reject(Error('No se pudo procesar el modelo.'))
      reader.onmessage = (e) => (e.data.error ? reject(Error(e.data.error)) : resolve(e.data))
      reader.postMessage({
        params: { filename: file.name, raw: true, body: -1, positions: [], mode: 'joints',
          axis: 'x', scale: 100, buildItem },
        file: buffer,
      }, [buffer])
    })
    let result = await process(raw)
    if (result.buildItems) {
      clearTimeout(timer)
      if (!active()) throw Error('Importación cancelada.')
      buildItem = await chooseItem(result.buildItems)
      if (!active()) throw Error('Importación cancelada.')
      result = await process(result.file)
    }
    const count = result.meshes.reduce((n, m) => n + m.ix.length, 0)
    if (count > stlQuoteFaces * 3)
      throw Error('Para más de 600 000 triángulos, abre una copia en formato STL binario.')
    const arr = new Float32Array(count * 3)
    let offset = 0
    for (const { pos, ix } of result.meshes)
      for (const k of ix) {
        arr[offset++] = pos[3 * k]
        arr[offset++] = pos[3 * k + 1]
        arr[offset++] = pos[3 * k + 2]
      }
    const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(arr, 3))
    geometry.userData.painted = !!result.painted
    if (/\.3mf$/i.test(file.name)) geometry.userData.buildItem = buildItem === 'ask' ? -1 : buildItem
    return geometry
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

function chooseItem(ids) {
  return new Promise((resolve, reject) => {
    const dialog = modal('Elige qué importar', `
      <p>El 3MF contiene ${ids.length} elementos. Si hay varias placas, elige uno para imprimirlo por separado. La cotización admite hasta 600 000 triángulos.</p>
      <label>Contenido del 3MF
        <select id="buildItem" style="width:100%;padding:12px">
          ${ids.map((id, index) => `<option value="${index}">Elemento ${index + 1} · Objeto ${id}</option>`).join('')}
          <option value="-1">Todos en su posición original</option>
        </select>
      </label>
      <div class="end"><button class="btn" id="importItem">Importar</button></div>`)
    dialog.querySelector('#importItem').onclick = () => {
      resolve(Number(dialog.querySelector('#buildItem').value))
      dialog.close()
    }
    dialog.addEventListener('close', () => reject(Error('Importación cancelada.')), {once:true})
  })
}
