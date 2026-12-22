import { download } from '../shared/common.js'
import { createBackupQueue } from './autosave-core.js'
import './project-autosave.css'

// Binary sources often exceed the localStorage limit. Do not persist file handles.
function drafts(mode, run) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('impretam-drafts', 1)
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('drafts', { keyPath: 'id' })
      store.createIndex('scope', 'scope')
    }
    request.onerror = request.onblocked = () => reject(Error('No se pudo abrir la memoria local.'))
    request.onsuccess = () => {
      const db = request.result
      try {
        const tx = db.transaction('drafts', mode)
        const result = run(tx.objectStore('drafts'))
        tx.oncomplete = () => resolve(result.result)
        tx.onabort = () => reject(tx.error)
      } catch (error) {
        reject(error)
      } finally {
        db.close()
      }
    }
  })
}

export function createProjectAutosave({ snapshot, name, extension = '.impretam', scope = 'designs', canSave = () => true }) {
  let panel, paused = false, disposed = false, generation = 0
  const hasPicker = typeof window.showSaveFilePicker === 'function'
  const queue = createBackupQueue({
    snapshot, name, extension, scope,
    writeDraft: entry => drafts('readwrite', store => store.put(entry)),
    notify,
  })

  function notify(state, warning = '') {
    if (!panel || disposed) return
    panel.querySelector('[data-state]').textContent = state
    panel.querySelector('[role=alert]').textContent = warning
    panel.querySelector('[data-unlink]').hidden = !queue.linked
    panel.querySelector('[data-link]').disabled = queue.linked || paused
    panel.querySelector('[data-pause]').textContent = paused ? 'Reanudar' : 'Pausar'
    if (warning) panel.open = true
  }
  function leaving(event) {
    if (queue.pending) {
      queue.flush()
      event.preventDefault()
      event.returnValue = true
    }
  }
  function hidden() {
    if (document.visibilityState === 'hidden') queue.flush()
  }
  function mount(container) {
    container.innerHTML = `<details class="projectBackup">
      <summary>Autoguardado <small data-state role="status"></small></summary>
      <p>El borrador queda en este navegador. Para continuar en otra computadora, elige un archivo en una carpeta privada que ya se sincronice con Drive o OneDrive.</p>
      <div class="backupButtons">
        <button type="button" data-link ${hasPicker ? '' : 'hidden'}>Elegir archivo sincronizado</button>
        <button type="button" data-unlink hidden>Desconectar archivo</button>
        <button type="button" data-copy-file>Descargar copia</button>
        <button type="button" data-pause>Pausar</button>
      </div>
      <p>${hasPicker
        ? 'Solo se actualiza el archivo que elijas durante esta sesión. Comprueba la sincronización en tu carpeta antes de cambiar de equipo.'
        : 'Este navegador requiere descargar una copia después de cada cambio que quieras llevar a otro equipo.'}</p>
      <p role="alert"></p>
    </details>`
    panel = container.querySelector('.projectBackup')
    const link = panel.querySelector('[data-link]')
    link.onclick = async () => {
      if (!canSave()) return notify('Aún no hay una versión válida', 'Completa el modelo antes de elegir el archivo.')
      const current = generation
      link.disabled = true
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: queue.filename(),
          types: [{ description: 'Proyecto IMPRETAM', accept: { 'application/octet-stream': [extension] } }],
          excludeAcceptAllOption: true,
        })
        if (!disposed && current === generation)
          await queue.connect(handle, () => !disposed && current === generation)
      } catch (error) {
        if (error.name !== 'AbortError')
          notify('Destino sin conectar', 'Elige un archivo ' + extension + ' o descarga una copia.')
      } finally {
        link.disabled = queue.linked || paused
      }
    }
    panel.querySelector('[data-unlink]').onclick = () => queue.disconnect()
    panel.querySelector('[data-copy-file]').onclick = async () => {
      try {
        const { blob, file } = await queue.capture()
        download(blob, file)
      } catch (error) {
        notify('Descarga pendiente', error.message)
      }
    }
    panel.querySelector('[data-pause]').onclick = () => {
      paused = !paused
      if (paused) {
        generation++
        queue.flush()
        queue.disconnect()
        notify('Pausado. El archivo se desconectó.')
      } else queue.changed()
    }
    window.addEventListener('beforeunload', leaving)
    document.addEventListener('visibilitychange', hidden)
    notify('Borrador local al editar')
  }
  return {
    mount,
    changed() { if (!paused && !disposed) queue.changed() },
    reset() {
      generation++
      queue.reset()
      if (paused) notify('Pausado')
    },
    flush: queue.flush,
    dispose() {
      disposed = true
      window.removeEventListener('beforeunload', leaving)
      document.removeEventListener('visibilitychange', hidden)
      return queue.flush()
    },
  }
}

export function mountDrafts(container, scope, open) {
  container.innerHTML = `<details class="projectBackup">
    <summary>Recuperar borradores de este navegador</summary>
    <div data-drafts></div><p role="alert"></p>
  </details>`
  const panel = container.querySelector('details')
  const list = panel.querySelector('[data-drafts]')
  const alert = panel.querySelector('[role=alert]')
  async function refresh() {
    alert.textContent = ''
    list.textContent = 'Buscando borradores…'
    try {
      const entries = await drafts('readonly', store => store.index('scope').getAll(scope))
      list.textContent = entries.length ? '' : 'Aún no hay borradores en este navegador.'
      for (const entry of entries.sort((a, b) => b.date - a.date)) {
        const row = document.createElement('div')
        row.className = 'backupButtons'
        row.innerHTML = '<strong></strong><button type="button">Abrir</button><button type="button">Descargar</button><button type="button">Eliminar</button>'
        row.querySelector('strong').textContent = entry.file + ' · ' + new Date(entry.date).toLocaleString('es-MX')
        const [restore, copy, remove] = row.querySelectorAll('button')
        restore.onclick = async () => {
          try {
            await open(new File([entry.blob], entry.file, { type: entry.blob.type }))
          } catch {
            alert.textContent = 'No se pudo abrir el borrador. Prueba a descargarlo.'
          }
        }
        copy.onclick = () => download(entry.blob, entry.file)
        remove.onclick = async () => {
          if (!window.confirm('¿Eliminar este borrador local de ' + entry.file + '?')) return
          try {
            await drafts('readwrite', store => store.delete(entry.id))
            await refresh()
          } catch {
            alert.textContent = 'No se pudo eliminar el borrador local.'
          }
        }
        list.append(row)
      }
    } catch {
      list.textContent = 'No hay acceso al almacenamiento de este navegador.'
    }
  }
  panel.ontoggle = () => { if (panel.open) refresh() }
}
