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
  free: 'Libre · cualquier impresora',
  ams: 'Bambu Lab A1 + AMS Lite',
  a1: 'Bambu Lab A1 · un filamento',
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
  if (printer !== 'free' && Math.max(...size) > 256.001)
    errors.push('El diseño supera los 256 mm del perfil seleccionado.')
  if (printer === 'ams' && colors.size > 4)
    errors.push('Este perfil admite hasta cuatro colores. Reduce la paleta o cambia de perfil.')
  if (printer === 'a1' && colors.size > 1)
    warnings.push('Para un solo filamento, usa STL o unifica los colores.')
  if (model.userData.nfc?.valid === false) errors.push('Revisa la posición de la etiqueta NFC.')
  if (model.userData.qr) {
    const { contrast, module } = model.userData.qr
    if (contrast < 3) warnings.push('El QR puede ser difícil de leer. Elige una base clara y un código oscuro.')
    if (module < 2 * nozzle) warnings.push('El QR es muy fino. Aumenta el ancho de la placa o acorta el texto.')
  }
  if (model.userData.hiddenRelief)
    warnings.push('Un tono del dibujo coincide con la base. Cambia el color de la base para que resalte.')
  if (model.userData.emptyDrawing)
    warnings.push('Solo queda la base. Pinta algún bloque o elige una plantilla para añadir relieve.')
  if (params.archivo?.userData?.painted)
    warnings.push('La exportación simplifica el color. Conserva el archivo original para compartir sus materiales.')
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

// Optional review callbacks run before disposal. The UI keeps only small
// thumbnails and the finished ZIP, never the Three.js models or their buffers.
export async function generateBatch(
  definition,
  base,
  variants,
  format,
  profile,
  signal,
  review = {},
) {
  if (
    !Array.isArray(variants) ||
    !variants.length ||
    variants.length > 10 ||
    !['3mf', 'stl'].includes(format)
  )
    throw Error('Elige de 1 a 10 variantes en STL o 3MF.')
  const engine = createEngine(definition),
    files = {},
    prepared = new Map()
  let bytes = 0,
    triangles = 0,
    firstError
  const stop = () => engine.dispose()
  signal?.addEventListener('abort', stop)
  try {
    for (const [i, variant] of variants.entries()) {
      signal?.throwIfAborted()
      let model, check, image, issue
      try {
        const params = engine.initialize({ ...base, ...variant })
        const key = JSON.stringify(variant)
        const cached = prepared.get(key)
        if (!cached) model = await engine.generateGeometry()
        signal?.throwIfAborted()
        check = cached?.check ?? assess(model, params, profile)
        triangles += check.triangles
        if (triangles > 500000) throw Error('El lote supera 500 000 triángulos.')
        image = cached ? cached.image : review.thumbnail?.(model, check)
        if (check.errors.length) throw Error(check.errors.join(' '))
        const file =
          cached?.data ?? (format === '3mf' ? engine.export3MF(model) : engine.exportSTL(model))
        bytes += cached ? file.byteLength : file.size
        if (bytes > 32 * 1024 * 1024) throw Error('El lote supera 32 MiB.')
        const data = cached?.data ?? new Uint8Array(await file.arrayBuffer())
        if (!cached) prepared.set(key, { data, image, check })
        files['IMPRETAM-' + String(i + 1).padStart(2, '0') + '.' + format] = data
      } catch (e) {
        signal?.throwIfAborted()
        issue = e.message
        const error = Error('Variante ' + (i + 1) + ' · ' + issue, { cause: e })
        if (!review.onVariant) throw error
        firstError ??= error
      } finally {
        releaseModel(model)
      }
      signal?.throwIfAborted()
      review.onVariant?.({ index: i, check, image, issue })
      if (triangles > 500000 || bytes > 32 * 1024 * 1024) break
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    signal?.throwIfAborted()
    if (firstError) throw firstError
    return new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' })
  } finally {
    signal?.removeEventListener('abort', stop)
    engine.dispose()
  }
}
