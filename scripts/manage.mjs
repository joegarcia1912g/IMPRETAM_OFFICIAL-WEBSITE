import { spawn } from 'node:child_process'
import { database } from '../server/database.mjs'
import { createManager } from '../server/manager.mjs'

const { DB } = database()
const manager = createManager(DB)
manager.server.on('close', () => DB.close())
manager.server.listen(0, '127.0.0.1', () => {
  const url = manager.url()
  console.log('Panel privado de IMPRETAM. Deja abierta esta ventana mientras lo usas.')
  console.log('Si no se abre el navegador, copia esta dirección privada. No la compartas.\n' + url)
  if (process.platform === 'win32')
    spawn('explorer.exe', [url], { windowsHide: true, stdio: 'ignore' }).on('error', () => {})
})
