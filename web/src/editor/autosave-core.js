const changedElsewhere = 'El archivo cambió fuera del editor. Elige otro nombre para conservar ambas versiones.'

async function stamp(handle) {
  const file = await handle.getFile()
  return file.size + '/' + file.lastModified
}

// Recheck before committing a replacement, including while a large STL is being written.
async function replaceFile(target, blob) {
  const { handle } = target
  if (target.failed || await stamp(handle) !== target.version) throw Error(changedElsewhere)
  const stream = await handle.createWritable()
  try {
    await stream.write(blob)
    if (await stamp(handle) !== target.version) throw Error(changedElsewhere)
    await stream.close()
    target.version = await stamp(handle)
  } catch (error) {
    await stream.abort().catch(() => {})
    throw error
  }
}

export function createBackupQueue({ snapshot, name, extension, scope, writeDraft, notify, delay = 900 }) {
  let id, timer, target, dirty = false, busy = 0, revision = 0
  let tail = Promise.resolve()
  function filename() {
    const safe = String(name() || 'Proyecto').replace(/[^\p{L}\p{N} _-]/gu, '_').trim().slice(0, 64)
    return 'IMPRETAM-' + (safe || 'Proyecto') + extension
  }
  function capture() {
    const file = filename()
    const value = snapshot()
    return Promise.resolve(value).then(blob => {
      if (!(blob instanceof Blob) || !blob.size) throw Error('El proyecto todavía no está listo.')
      return { file, blob }
    })
  }
  function flush() {
    clearTimeout(timer)
    if (!dirty) return tail
    dirty = false
    busy++
    const ticket = revision
    const destination = target
    id ??= crypto.getRandomValues(new Uint32Array(4)).join('-')
    const key = id
    // Take a snapshot synchronously before the editor is reset or destroyed.
    const captured = (async () => capture())().catch(error => ({ error }))
    tail = tail.then(async () => {
      const saved = await captured
      if (saved.error) throw saved.error
      let local = true, problem = ''
      try {
        await writeDraft({ id: key, scope, ...saved, date: Date.now() })
      } catch {
        local = false
      }
      if (destination) {
        try {
          await replaceFile(destination, saved.blob)
        } catch (error) {
          destination.failed = true
          if (destination === target) target = null
          problem = error.message === changedElsewhere ? changedElsewhere :
            'No se pudo actualizar el archivo. Vuelve a elegir el destino.'
        }
      }
      if (ticket !== revision) return
      const fileSaved = destination && !problem
      const status = fileSaved ? 'Archivo guardado · ' + destination.handle.name :
        local ? 'Borrador guardado en este navegador' : 'Sin guardar. Descarga una copia.'
      const warning = !local && fileSaved ? 'No hay espacio o acceso para un borrador local.' : problem
      notify(status, warning)
    }).catch(error => {
      if (ticket === revision) notify('No se guardó esta versión', error.message || 'Revisa los parámetros.')
    }).finally(() => { busy-- })
    return tail
  }
  function changed() {
    revision++
    dirty = true
    clearTimeout(timer)
    timer = setTimeout(flush, delay)
    notify('Guardando cambios…')
  }
  async function connect(handle, active = () => true) {
    if (!handle.name.toLowerCase().endsWith(extension))
      throw Error('Elige un archivo con extensión ' + extension + '.')
    const version = await stamp(handle)
    if (!active()) return
    target = { handle, version }
    changed()
    await flush()
  }
  function disconnect() {
    target = null
    revision++
    notify('Destino desconectado. Se intentará guardar en este navegador.')
  }
  function reset() {
    flush()
    revision++
    id = target = null
    notify('Borrador local al editar')
  }
  return {
    changed, flush, reset, connect, disconnect, capture, filename,
    get linked() { return !!target },
    get pending() { return dirty || busy > 0 },
  }
}
