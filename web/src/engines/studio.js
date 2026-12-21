import { zipSync } from 'fflate'
import { Box3, Vector3 } from 'three'
import { stl, mf } from '../export/export.js'

// One instance per editor or batch. Renderers own returned previews.
export function releaseModel(root) {
  const resources = new Set()
  root?.traverse((mesh) => {
    if (!mesh.isMesh) return
    resources.add(mesh.geometry)
    for (const m of [mesh.material].flat()) {
      resources.add(m)
      for (const v of Object.values(m)) if (v?.isTexture) resources.add(v)
    }
  })
  for (const item of resources) item.dispose()
}

export function createEngine(definition) {
  const { fields, build } = definition
  const defaults = Object.fromEntries(fields.map((f) => [f.key, f.value]))
  let params = defaults,
    controller,
    cache = {}
  function validateInput(input) {
    const data = { ...defaults, ...input }
    for (const f of fields) {
      const value = data[f.key]
      let ok = true
      if (f.type === 'range')
        ok =
          Number.isFinite(value) &&
          value >= f.min &&
          value <= f.max &&
          (f.step < 1 || Number.isInteger(value))
      if (f.type === 'color') ok = typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)
      if (f.type === 'select') ok = f.options.some((o) => o.value === value)
      if (f.type === 'text') ok = typeof value === 'string' && value.length <= (f.maxLength || 60)
      if (f.type === 'artwork') ok = typeof value === 'string' && value.length <= 196616
      if (!ok) throw Error('Revisa el campo «' + f.label + '».')
    }
    return data
  }
  function initialize(input = {}) {
    params = validateInput(input)
    return { ...params }
  }
  function updateParameters(changes) {
    return initialize({ ...params, ...changes })
  }
  async function generateGeometry(input = params) {
    const data = validateInput(input)
    controller?.abort()
    const active = (controller = new AbortController())
    const model = await build(data, { cache, signal: active.signal })
    if (active.signal.aborted) {
      releaseModel(model)
      active.signal.throwIfAborted()
    }
    if (
      !model?.children.length ||
      !Number.isFinite(new Box3().setFromObject(model).getSize(new Vector3()).length())
    ) {
      releaseModel(model)
      throw Error('Revisa las medidas del diseño.')
    }
    return model
  }
  function dispose() {
    controller?.abort()
    cache = {}
    params = defaults
  }
  return {
    initialize,
    validateInput,
    generateGeometry,
    updateParameters,
    generatePreview: generateGeometry,
    exportSTL: stl,
    export3MF: (model, slicer = 'bambu') => mf(model, slicer),
    dispose,
  }
}

export const profiles = {
  ams: 'Bambu Lab A1 + AMS Lite',
  a1: 'Bambu Lab A1 · un filamento',
  free: 'Sin límite de impresora',
}
export function assess(model, params, { printer = 'ams', nozzle = 0.4 } = {}) {
  if (!Object.hasOwn(profiles, printer) || ![0.2, 0.4].includes(nozzle))
    throw Error('Perfil de impresión inválido.')
  const size = new Box3().setFromObject(model).getSize(new Vector3()).toArray()
  const colors = new Set(),
    warnings = [],
    errors = []
  let triangles = 0
  model.traverse((m) => {
    if (!m.isMesh) return
    colors.add(m.material.color.getHexString())
    triangles += (m.geometry.index || m.geometry.attributes.position).count / 3
  })
  if (printer !== 'free' && Math.max(...size) > 256.001) errors.push('Excede los 256 mm de la A1.')
  if (printer === 'ams' && colors.size > 4)
    errors.push('AMS Lite admite hasta cuatro colores. Reduce la paleta o cambia de perfil.')
  if (printer === 'a1' && colors.size > 1)
    warnings.push('Para un solo filamento, usa STL o unifica los colores.')
  if (model.userData.nfc?.valid === false) errors.push('Revisa la posición de la etiqueta NFC.')
  if (params.pared < nozzle * 2 || params.espesor < nozzle * 2)
    warnings.push('El grosor es menor a dos diámetros de boquilla.')
  if (model.userData.lost)
    warnings.push(
      'Se perdió parte de un color al reducir el dibujo. Aumenta el detalle o engrosa los trazos.',
    )
  if (model.userData.detail < nozzle)
    warnings.push(
      'Hay celdas de dibujo más finas que la boquilla. Amplía el dibujo o baja el detalle.',
    )
  if (params.holgura < nozzle)
    warnings.push('La holgura es menor que la boquilla. Comprueba el ajuste con una muestra.')
  return { colors: [...colors], size, triangles, warnings, errors }
}

export async function generateBatch(definition, base, variants, format, profile, signal) {
  if (
    !Array.isArray(variants) ||
    !variants.length ||
    variants.length > 10 ||
    !['3mf', 'stl'].includes(format)
  )
    throw Error('Elige de 1 a 10 variantes en STL o 3MF.')
  const engine = createEngine(definition),
    files = {}
  let bytes = 0,
    triangles = 0
  const stop = () => engine.dispose()
  signal?.addEventListener('abort', stop)
  try {
    for (const [i, variant] of variants.entries()) {
      signal?.throwIfAborted()
      let model
      try {
        const params = engine.initialize({ ...base, ...variant })
        model = await engine.generateGeometry()
        const check = assess(model, params, profile)
        if (check.errors.length) throw Error(check.errors.join(' '))
        triangles += check.triangles
        if (triangles > 500000) throw Error('El lote supera 500 000 triángulos.')
        const file = format === '3mf' ? engine.export3MF(model) : engine.exportSTL(model)
        bytes += file.size
        if (bytes > 32 * 1024 * 1024) throw Error('El lote supera 32 MiB.')
        files['IMPRETAM-' + String(i + 1).padStart(2, '0') + '.' + format] = new Uint8Array(
          await file.arrayBuffer(),
        )
      } catch (e) {
        throw Error('Variante ' + (i + 1) + ' · ' + e.message, { cause: e })
      } finally {
        releaseModel(model)
      }
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    signal?.throwIfAborted()
    return new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' })
  } finally {
    signal?.removeEventListener('abort', stop)
    engine.dispose()
  }
}
