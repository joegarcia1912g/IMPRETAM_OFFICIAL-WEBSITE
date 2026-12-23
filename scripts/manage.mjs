import { spawn } from 'node:child_process'
import { database } from '../server/database.mjs'
import { createManager } from '../server/manager.mjs'

const { DB } = database()
let store
try {
  const { previewStore } = await import('../web/preview.mjs')
  store = await previewStore()
} catch (err) {
  console.warn(
    'No se pudo iniciar la vista previa. Abre la tienda con Abrir IMPRETAM.cmd.',
    err.message,
  )
}
const manager = createManager(DB, store?.url || null)
manager.server.on('close', () => {
  store?.close?.()
  DB.close()
})
manager.server.listen(0, '127.0.0.1', () => {
  const url = manager.url()
  console.log('Panel privado de IMPRETAM. Deja abierta esta ventana mientras lo usas.')
  console.log('Si no se abre el navegador, copia esta dirección privada. No la compartas.\n' + url)
  if (process.platform === 'win32')
    spawn('explorer.exe', [url], { windowsHide: true, stdio: 'ignore' }).on('error', () => {})
})
