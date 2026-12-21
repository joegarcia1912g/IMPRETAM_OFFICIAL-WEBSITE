import { i, toast } from '../shared/common.js'

export function mountVisualSearch(holder, mode) {
  holder.innerHTML = `<button class="linebtn" type="button">${i('Camera', 18)} ${mode === 'models' ? 'Buscar modelos 3D por foto' : 'Buscar repuestos por foto'}</button>`
  const button = holder.querySelector('button')
  button.onclick = async () => {
    button.disabled = true
    try {
      const { openVisualSearch } = await import('./visual-dialog.js')
      if (button.isConnected) openVisualSearch(mode)
    } catch {
      toast('No se pudo abrir la búsqueda por foto. Vuelve a intentarlo.')
    } finally {
      button.disabled = false
    }
  }
}
