import { range, color, choice } from '../../geometry/shapes.js'
import { solid, rectangle, circle, reversed } from '../../geometry/text-models.js'

async function trace(input, signal) {
  if (typeof Worker === 'undefined') return (await import('./vectorize.js')).vectorize(input)
  const { default: ImageWorker } = await import('./image-worker.js?worker')
  signal?.throwIfAborted()
  const worker = new ImageWorker()
  let timeout, cancel
  try {
    return await new Promise((resolve, reject) => {
      cancel = () => reject(signal.reason)
      signal?.addEventListener('abort', cancel, { once: true })
      timeout = setTimeout(
        () => reject(Error('El trazado tardó demasiado. Prueba una resolución menor.')),
        12000,
      )
      worker.onerror = () => reject(Error('No se pudo iniciar el trazado.'))
      worker.onmessage = ({ data }) =>
        data.error ? reject(Error(data.error)) : resolve(data.result)
      worker.postMessage(input)
    })
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', cancel)
    worker.terminate()
  }
}

function artwork(svg) {
  const fields = [
    { type: 'artwork', key: 'arte', label: svg ? 'Dibujo SVG' : 'Imagen', value: '', svg },
    ...(svg
      ? [
          choice('trazado', 'Trazado del SVG', {
            auto: 'Vectorial cuando sea posible',
            pixeles: 'Usar la imagen en píxeles',
          }),
        ]
      : [
          choice('recorte', 'Fondo de la imagen', {
            conservar: 'Conservar el fondo',
            suave: 'Quitar fondo uniforme',
            amplio: 'Quitar fondo con tonos similares',
          }),
          choice('contorno', 'Bordes del relieve', {
            original: 'Conservar los píxeles',
            suavizar: 'Suavizar escalones',
          }),
        ]),
    range('tamano', 'Lado mayor del dibujo', svg ? 80 : 48, 30, 150),
    choice('resolucion', svg ? 'Detalle si se usan píxeles' : 'Detalle', {
      media: 'Medio · 64 px',
      baja: 'Bajo · 32 px',
      alta: 'Alto · 96 px',
      fino: 'Fino · hasta 192 px',
    }),
    range('colores', 'Colores del dibujo', 3, 1, 3, 1, ''),
    range('espesor', 'Grosor de la base', 2, 1.2, 5, 0.2),
    range('relieve', 'Altura del relieve', 0.8, 0.4, 3, 0.2),
    range('separacion', 'Separación entre colores', 0.1, 0.04, 0.3, 0.02),
    ...(svg ? [] : [range('orificio', 'Diámetro del orificio', 4, 3, 7, 0.5)]),
    color(svg ? '#473780' : '#ffefd6', 'fondo', 'Base'),
    choice('paleta', 'Colores del relieve', { original: 'Del archivo', manual: 'Elegir colores' }),
    ...['#14616e', '#ed7742', '#ffc14e'].map((c, i) => color(c, 'tono' + i, 'Color ' + (i + 1))),
  ]
  const defaults = Object.fromEntries(fields.map((f) => [f.key, f.value]))
  return {
    fields,
    async build(input = {}, context = {}) {
      const p = { ...defaults, ...input }
      const { arte, colores, tamano, separacion } = p
      const options = {
        svg,
        arte,
        trazado: p.trazado,
        colores,
        tamano,
        separacion,
        recorte: p.recorte,
        contorno: p.contorno,
        resolucion: { baja: 32, media: 64, alta: 96, fino: 192 }[p.resolucion],
      }
      const { cache, signal } = context
      let data = cache?.tracing
      if (!data || Object.keys(options).some((key) => options[key] !== data.input[key])) {
        const result = await trace(options, signal)
        signal?.throwIfAborted()
        data = { input: options, result }
        if (cache) cache.tracing = data
      }
      function buildRelief({ width, height, layers, detail, lost, removedPixels, vector, reduced, fallback }) {
        const extra = svg ? 0 : p.orificio + 4
        const base = [rectangle(-extra / 2, 0, width + 5 + extra, Math.max(height + 5, extra + 1), 3)]
        if (extra) base.push(reversed(circle(-width / 2 - 2.5 - extra / 2, 0, p.orificio / 2)))
        const [first, ...rest] = layers.map((l, i) => ({
          ...l,
          name: 'Tono ' + (i + 1),
          color: p.paleta === 'manual' ? p['tono' + i] : l.color,
        }))
        const model = solid(base, { ...p, tinta: first.color }, first.paths, rest)
        const method = vector ? 'contornos vectoriales' : `detalle de ${+detail.toFixed(2)} mm`
        Object.assign(model.userData, {
          lost, removedPixels, detail, vector, reduced, fallback,
          palette: layers.map(l => l.color),
          printNote: `Dibujo ${+width.toFixed(2)} × ${+height.toFixed(2)} mm · ${method}`,
          hiddenRelief: [first, ...rest].some(layer => layer.color.toLowerCase() === p.fondo.toLowerCase()),
        })
        return model
      }
      if (data.result.vector) {
        try {
          return buildRelief(data.result)
        } catch {
          const result = await trace({ ...options, trazado: 'pixeles' }, signal)
          signal?.throwIfAborted()
          data.result = { ...result, fallback: true }
        }
      }
      try {
        return buildRelief(data.result)
      } catch {
        throw Error('El contorno no se pudo cerrar. Reduce el detalle o simplifica el dibujo.')
      }
    },
  }
}

export const imageTools = { imagen: artwork(false), vector: artwork(true) }
