// Pruebas de los alojamientos NFC en las mallas reales de STL y 3MF.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { strFromU8, unzipSync } from 'fflate'
import Module from 'manifold-3d'
import { build } from 'vite'
import { stl, mf } from '../src/export/export.js'
import { nfcDefaults } from '../src/geometry/pocket.js'

async function loadModels() {
  const [bundle] = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      target: 'es2022',
      lib: {
        entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)),
        formats: ['es'],
      },
    },
  })
  const code = bundle.output.find((f) => f.type === 'chunk' && f.isEntry).code
  const library = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  return library.textModels
}

function near(actual, expected, message, tolerance = 0.001) {
  assert(Math.abs(actual - expected) <= tolerance, message + ' · ' + actual + ' vs. ' + expected)
}

// Leer los triángulos que verá el laminador, sin confiar en la malla del visor.
async function exportedSolid(M, group) {
  const data = new DataView(await stl(group.clone()).arrayBuffer())
  const count = data.getUint32(80, true)
  assert(count > 0 && data.byteLength === 84 + count * 50, 'STL vacío o incompleto')
  const files = unzipSync(new Uint8Array(await mf(group.clone()).arrayBuffer()))
  const xml = strFromU8(files['3D/3dmodel.model'])
  assert.match(xml, /<model [^>]*unit="millimeter"/)
  const vertices = []
  const triangles = []
  for (const [, x, y, z] of xml.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)) {
    assert([+x, +y, +z].every(Number.isFinite), 'Coordenadas 3MF inválidas')
    vertices.push(+x, +y, +z)
  }
  for (const [, a, b, c] of xml.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)) {
    for (const vertex of [+a, +b, +c]) {
      const i = triangles.length
      const pos = 84 + Math.floor(i / 3) * 50 + 12 + (i % 3) * 12
      for (let d = 0; d < 3; d++)
        near(data.getFloat32(pos + 4 * d, true), vertices[vertex * 3 + d], 'STL y 3MF distintos', 1e-5)
      triangles.push(vertex)
    }
  }
  assert.equal(triangles.length, count * 3, 'Se perdieron caras al exportar')
  const body = new M.Manifold(
    new M.Mesh({
      numProp: 3,
      vertProperties: Float32Array.from(vertices),
      triVerts: Uint32Array.from(triangles),
    }),
  )
  assert.equal(body.status(), 'NoError', 'Malla abierta o no orientada')
  assert(body.volume() > 0)
  near(body.boundingBox().min[2], 0, 'La base no está en la cama')
  return body
}

function checkPocket(body, params, placement) {
  assert(placement?.valid, placement?.reason || 'No se generó el alojamiento NFC')
  const { x, y, r, from, to } = placement
  const embedded = params.nfcTipo === 'interno'
  const radius = params.nfcDiametro / 2 + params.nfcHolgura
  near(r, radius, 'Radio con holgura incorrecto')
  if (params.nfcX != null) near(x, params.nfcX, 'Centro X desplazado')
  if (params.nfcY != null) near(y, params.nfcY, 'Centro Y desplazado')
  near(to - from, params.nfcFondo, 'Profundidad incorrecta')
  if (embedded) assert(from > 0, 'Falta la cubierta inferior del tag')
  else near(from, 0, 'El adhesivo debe poder entrar por el reverso')
  assert(params.espesor - to >= 0.799, 'Espesor insuficiente sobre el tag')
  const shells = body.decompose()
  assert.equal(shells.filter((s) => s.volume() > 0).length, 1, 'Base con piezas sueltas')
  const cavities = shells.filter((s) => s.volume() < 0)
  assert.equal(cavities.length, embedded ? 1 : 0, 'Cantidad de cavidades cerradas incorrecta')
  // Un corte antes y otro después de cada superficie verifican la altura real
  // del hueco, también cuando comparte la misma malla que el exterior.
  function findHole(z) {
    return body
      .slice(z)
      .toPolygons()
      .find((loop) => {
        if (loop.length < 24) return false
        return loop.every(([u, v]) => Math.abs(Math.hypot(u - x, v - y) - radius) < 0.035)
      })
  }
  const hole = findHole((from + to) / 2)
  assert(hole, 'El corte circular está ausente, descentrado o es de otro tamaño')
  for (const [axis, expected] of [x, y].entries()) {
    const coords = hole.map(point => point[axis])
    near((Math.max(...coords) + Math.min(...coords)) / 2, expected, 'El hueco exportado cambió de centro', 0.002)
  }
  const area = hole.reduce((sum, [x0, y0], j) => {
    const [x1, y1] = hole[(j + 1) % hole.length]
    const clearance = Math.abs((x0 - x) * (y1 - y) - (x1 - x) * (y0 - y)) / Math.hypot(x1 - x0, y1 - y0)
    assert(clearance >= radius - 1e-5, 'La holgura radial se perdió al triangular la circunferencia')
    return sum + (x0 * y1 - x1 * y0) * 0.5
  }, 0)
  const ideal = Math.PI * radius ** 2
  near(-area, ideal, 'Área u orientación del hueco incorrecta', 0.005 * ideal)
  assert(findHole(from + 0.01) && findHole(to - 0.01), 'Alojamiento demasiado corto')
  assert(!findHole(to + 0.01), 'El hueco invade la cara superior')
  if (embedded) {
    assert(!findHole(from - 0.01), 'El hueco invade la base')
    near(-cavities[0].volume(), -area * params.nfcFondo, 'Volumen de la cavidad incorrecto', 0.02)
  }
  return -area * params.nfcFondo
}

async function main() {
  assert.equal(nfcDefaults.nfcDiametro, 20, 'Cambió el diámetro de referencia solicitado')
  assert.equal(nfcDefaults.nfcHolgura, 0.2)
  assert.equal(nfcDefaults.nfcFondo, 0.8)
  const models = await loadModels()
  const M = await Module()
  M.setup()
  const params = (id, extra) => ({
    ...Object.fromEntries(models[id].fields.map((f) => [f.key, f.value])),
    ...nfcDefaults,
    nfc: true,
    ...extra,
  })
  const cases = [
    ...['casita','hotel','medalla','estrella'].map(id => [id, { nfcDiametro: 25 }]),
    ['nombre', { texto: 'Sofía' }],
    ['nombre', { texto: 'Sofía', nfcDiametro: 25 }],
    ['nombre', { texto: 'ImpreTam', nfcDiametro: 25, aro: 'derecha' }],
    ['nombre', { texto: 'María Fernanda', nfcDiametro: 30 }],
    ['nombre', { texto: 'Sofía', nfcDiametro: 30, nfcX: 0, nfcY: -6, nfcBase: true }],
    ['placa', { ancho: 70, nfcDiametro: 25, nfcX: 2.35, nfcY: -1.25, nfcBase: false }],
    ['placa', { ancho: 70, nfcDiametro: 25, nfcX: 0, nfcY: 22, nfcBase: true }],
    ['mascota', { forma: 'hueso', nfcDiametro: 25, nfcX: 0, nfcY: -3, nfcBase: true }],
    ['nombre', { alto: 12, borde: 1.8, texto: 'Málaga', fuente: 'lilita' }],
    ['nombre', { alto: 38, borde: 4, texto: 'José', fuente: 'barlow', nfcX: 4, nfcY: -2 }],
    ['placa', { estado: 'TAMPS', nfcX: 8.35, nfcY: -3.65, nfcBase: false }],
    ['placa', { ancho: 50, nfcX: 0, nfcY: 0, espesor: 2.4 }],
    ['placa', { ancho: 90, espesor: 3, nfcDiametro: 24, nfcHolgura: 0.35, nfcFondo: 1.2, nfcBase: false }],
    ['mascota', { forma: 'hueso', telefono: '833 123 4567' }],
    ['mascota', { forma: 'hueso', texto: 'Rufo', ancho: 40 }],
    ['mascota', { forma: 'redonda', texto: 'Nala', ancho: 46, fuente: 'poppins' }],
    ['mascota', { forma: 'ovalada', texto: 'Ñoño', ancho: 80, fuente: 'righteous' }],
  ]
  for (const [id, spec] of cases) {
    for (const nfcTipo of ['adhesivo', 'interno']) {
      const options = params(id, { ...spec, nfcTipo })
      const group = await models[id].build(options)
      if (id === 'nombre' && options.nfcX == null && options.nfcY == null) {
        const tag = group.userData.nfc
        const [left, right, bottom, top] = tag.limits
        near(tag.x, (left + right) / 2, 'El hueco debe estar al centro de la silueta original')
        near(tag.y, (bottom + top) / 2, 'Alto del centro desplazado')
      }
      const body = await exportedSolid(M, group)
      const volume = checkPocket(body, options, group.userData.nfc)
      if (!options.nfcBase) {
        const plain = await exportedSolid(M, await models[id].build({ ...options, nfc: false }))
        near(
          plain.volume() - body.volume(),
          volume,
          'El espacio NFC modifica otras zonas de la placa',
          0.02,
        )
      }
      console.log('✓ NFC', id, spec.forma || spec.texto || '', nfcTipo, '·', options.nfcDiametro, 'mm')
    }
  }

  const p = params('placa', { nfcTipo: 'adhesivo', nfcX: 0, nfcY: 0 })
  const h = p.ancho * 0.56
  const invalid = [
    ['sobre la argolla', { nfcX: -0.364 * p.ancho, nfcY: h / 2 - Math.max(5.8, h * 0.15) }],
    ['fuera de la pieza', { nfcX: 1000 }],
    ['sobre el borde sin completar la base', { nfcX: p.ancho / 2 - 2, nfcBase: false }],
    ['demasiado profundo', { nfcFondo: p.espesor + 1 }],
    ['sin espacio para la cubierta inferior', { nfcTipo: 'interno', espesor: 2 }],
    ['de diámetro negativo', { nfcDiametro: -20 }],
  ]
  for (const [label, spec] of invalid) {
    const group = await models.placa.build({ ...p, ...spec })
    const { valid, reason } = group.userData.nfc
    assert.equal(valid, false, 'Se aceptó un NFC ' + label)
    assert(reason?.trim(), 'Falta el mensaje para NFC ' + label)
    // El editor muestra la pieza original cuando rechaza la posición.
    const plain = await models.placa.build({ ...p, ...spec, nfc: false })
    assert.deepEqual(await stl(group).arrayBuffer(), await stl(plain).arrayBuffer(), 'Base alterada')
  }
  console.log('✓ Se rechazaron', invalid.length, 'ubicaciones o medidas no válidas')
}

main().catch((error) => {
  console.error('Error NFC ·', error.message.slice(0, 250), error.stack?.split('\n')[1]?.slice(0, 140))
  process.exitCode = 1
})
