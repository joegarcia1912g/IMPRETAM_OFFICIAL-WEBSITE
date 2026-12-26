import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { analyzeSTL } from '../shared/print-rate.js'
import { cost, starter } from '../shared/tariff.js'

export function extrusionTime(volume, quantity = 1) {
  // Same reference profile as the speed calculator, with a solid fill.
  const flow = 0.45 * 0.2 * 100
  const minutes = Math.ceil((volume * quantity * 1000) / (flow * 60))
  if (!Number.isFinite(minutes) || minutes < 1) return ''
  const hours = Math.floor(minutes / 60)
  return [hours && hours + ' h', minutes % 60 && (minutes % 60) + ' min'].filter(Boolean).join(' ')
}

export function printEstimate(model, quoteOnly = false) {
  const pending = '<div class="printEstimate"><strong>Por cotizar</strong>'
  try {
    model.updateMatrixWorld(true)
    const { volume } = analyzeSTL(new STLExporter().parse(model, { binary: true }))
    if (quoteOnly) {
      const time = extrusionTime(volume)
      return pending + (time ? '<details><summary>Extrusión estimada · ' + time +
        '</summary><small>Una pieza maciza a 9 mm³/s, sin soportes ni pausas. El taller confirma el plazo.</small></details>' : '') + '</div>'
    }
    const price = cost({ volume, mat: 'PLA', qty: 1 }, starter) / 100
    return `<div class="printEstimate"><strong>$${price.toFixed(2)} MXN</strong> · Ejemplo en PLA
      <details><summary>Extrusión estimada · ${extrusionTime(volume)}</summary>
      <small>Una pieza maciza a 9 mm³/s, sin soportes ni pausas. El taller confirma el precio y el plazo de fabricación.</small></details></div>`
  } catch {
    // Some preview meshes are assemblies or open surfaces, unsuitable for a volume quote.
    return quoteOnly ? pending + '</div>' : ''
  }
}
