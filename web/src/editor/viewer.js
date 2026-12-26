import { nfcTools } from '../shared/nfc-tools.js'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {releaseModel as dispose} from '../engines/studio.js'
export {dispose}
// Lightweight CPU fallback for browsers without WebGL2.
export function fallback(canvas) {
  const ctx = canvas.getContext('2d')
  let w, h, img, depth
  const mat = new T.Matrix4(),
    norm = new T.Matrix3(),
    v = new T.Vector3(),
    l = new T.Vector3(-0.32, 0.55, 0.76).normalize()
  function resize(width, height) {
    const scale = Math.min(1.3, 950 / Math.max(width, height))
    w = canvas.width = Math.round(width * scale)
    h = canvas.height = Math.round(height * scale)
    depth = new Float32Array(w * h)
    img = ctx.createImageData(w, h)
  }
  function paint(scene, camera) {
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    depth.fill(Infinity)
    img.data.fill(0)
    scene.traverse((m) => {
      if (!m.isMesh) return
      mat.multiplyMatrices(camera.matrixWorldInverse, m.matrixWorld)
      norm.getNormalMatrix(mat)
      mat.premultiply(camera.projectionMatrix)
      const { position: p, normal: n, color: col } = m.geometry.attributes,
        ix = m.geometry.index
      const points = new Float32Array(p.count * 4),
        c = m.material.color.clone().convertLinearToSRGB()
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(mat)
        const a = 4 * k
        points[a] = ((v.x + 1) * w) / 2
        points[a + 1] = ((1 - v.y) * h) / 2
        points[a + 2] = v.z
        v.fromBufferAttribute(n, k).applyMatrix3(norm).normalize()
        points[a + 3] =
          (0.58 + 0.44 * Math.max(0, l.dot(v)) + 0.09 * v.z) * (col ? Math.sqrt(col.getX(k)) : 1)
      }
      for (let j = 0; j < (ix?.count ?? p.count); j += 3) {
        const a = 4 * (ix ? ix.getX(j) : j),
          b = 4 * (ix ? ix.getX(j + 1) : j + 1),
          d = 4 * (ix ? ix.getX(j + 2) : j + 2)
        const x0 = points[a],
          y0 = points[a + 1],
          x1 = points[b],
          y1 = points[b + 1],
          x2 = points[d],
          y2 = points[d + 1]
        const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if (Math.abs(den) < 0.00001) continue
        const X = Math.min(w - 1, Math.ceil(Math.max(x0, x1, x2))),
          Y = Math.min(h - 1, Math.ceil(Math.max(y0, y1, y2)))
        const left = Math.max(0, Math.floor(Math.min(x0, x1, x2)))
        for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2))); y <= Y; y++)
          for (let x = left; x <= X; x++) {
            const u = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / den
            if (u < 0) continue
            const f = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / den,
              g = 1 - u - f
            if (f < 0 || g < 0) continue
            const z = points[a + 2] * u + points[b + 2] * f + points[d + 2] * g,
              idx = y * w + x
            if (depth[idx] <= z) continue
            depth[idx] = z
            const t = 255 * (points[a + 3] * u + points[b + 3] * f + points[d + 3] * g)
            img.data.set([c.r * t, c.g * t, c.b * t, 255], idx * 4)
          }
      }
    })
    ctx.putImageData(img, 0, 0)
  }
  return { setSize: resize, render: paint, dispose() {} }
}
export function viewer(holder, id) {
  const canvas = holder.querySelector('canvas')
  const sample = id === 'keySample'
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  const renderer = context
    ? new T.WebGLRenderer({
        canvas,
        context,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      })
    : fallback(canvas)
  renderer.setPixelRatio?.(Math.min(2, window.devicePixelRatio))
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 10000)
  camera.up.set(0, 0, 1)
  // The build plate belongs to the scene only. It is never part of an export.
  let bed
  if (context && nfcTools.includes(id)) {
    bed = new T.Group()
    const mat = new T.MeshBasicMaterial({color:0x34414c,side:T.FrontSide})
    const surface = new T.Mesh(new T.PlaneGeometry(200,200),mat)
    const lines = new T.GridHelper(200,20,0x309689,0x4f626d)
    lines.rotation.x=Math.PI/2
    lines.position.z=0.03
    bed.add(surface,lines)
    scene.add(bed)
  }
  // On small screens, let the page scroll past the sticky preview.
  // Pinch-to-zoom, trackpad pinches and dedicated zoom buttons still work.
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (sample || (innerWidth <= 790 && !event.ctrlKey && !holder.closest('.big') && id !== 'flexi'))
        event.stopImmediatePropagation()
    },
    { capture: true, passive: true },
  )
  const orbit = new OrbitControls(camera, canvas)
  if (sample) {
    orbit.enableZoom = false
    canvas.style.touchAction = 'pan-y'
  }
  orbit.enablePan = false
  orbit.minZoom = 0.3
  orbit.maxZoom = 8
  orbit.zoomSpeed = 0.7
  const ceramic = id === 'anfora' || id === 'florero'
  scene.add(new T.HemisphereLight(0xfffdff, 0xe3e0ff, ceramic ? 0.76 : 1.32))
  const light = (x, y, z, intensity, color) => {
    let dir = new T.DirectionalLight(color, intensity)
    dir.position.set(x, y, z)
    scene.add(dir)
  }
  if (ceramic) {
    light(-3, -5, 4, 3.6, 0xfff4e8)
    light(4, 3, 3, 3.3, 0xcadfff)
    light(1, -3, -2, 0.42, 0xfff0de)
  } else {
    light(-4, -3, 7, 2.03, 0xfff9f5)
    light(4, 2, 3, 0.85, 0xe9ebff)
    light(1, 0, -4, 0.73, 0xfffaff)
  }
  let current,
    frame,
    done = false,
    size = new T.Vector3(1, 1, 1)
  function draw() {
    if (frame || done) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!done) {
        if (bed) bed.visible = camera.position.z > 1
        if (sample && current) fitSample()
        renderer.render(scene, camera)
        overlay?.()
      }
    })
  }
  function reset(mode) {
    const flat = [
      'imagen',
      'vector',
      'nombre',
      'placa',
      'mascota',
      'qr',
      'separador',
      'vaso',
      'bloques',
      'litofania',
      'letrero',
      'flecha',
      'horario',
      'casita',
      'hotel',
      'medalla',
      'estrella',
      'arcoiris',
      'orbita',
      'riel',
    ].includes(id)
    camera.position
      .set(
        ...(mode === 'back'
          ? [0, -0.00001, -1]
          : mode === 'top'
            ? [0, -0.00001, 1]
            : mode === 'front'
              ? [0, -1, 0.00001]
              : mode === 'flat'
                ? [-0.37, -0.6, 1]
                : sample
                  ? [-0.23, -0.55, 1]
                : mode === 'buddy'
                  ? [0.42, -1, 0.48]
                  : flat
                    ? (bed ? [-0.27,-0.62,0.84] : [0, -0.32, 1])
                    : ['organizador', 'cortador', 'clicker', 'teclado', 'cables', 'brocas', 'joyero'].includes(id)
                      ? [0.65, -1, 0.93]
                      : id === 'infinito' ? [0.12, -0.59, 1] : [0.46, -1, 0.42]),
      )
      .normalize()
      .multiplyScalar(Math.max(200, size.length() * 2))
    camera.zoom = 1
    orbit.target.set(0, 0, 0)
    orbit.update()
    resize()
  }
  // Keep the same drawing coordinates while an NFC pocket changes the outer contour.
  let fixedPlan = false, anchor = null, center = new T.Vector3()
  function alignModel() {
    if (!current) return
    if (fixedPlan && !anchor) {
      const tag = current.children[0]?.userData.nfc
      if (tag) {
        const [left, right, top, bottom] = tag.limits
        anchor = {
          center: new T.Vector3(tag.centerX, tag.centerY, center.z),
          size: new T.Vector3(right - left, Math.max(bottom - top, 2 * tag.r + 4), size.z),
        }
      } else anchor = { center: center.clone(), size: size.clone() }
    }
    current.position.copy(anchor?.center ?? center).negate()
  }
  // Keep the entire keychain in frame as it turns in the wide homepage canvas.
  // Project the actual outline, since the corners of the ring's box are empty.
  function fitSample() {
    const aspect = camera.right / camera.top
    camera.updateMatrixWorld()
    current.updateMatrixWorld()
    const matrix = new T.Matrix4()
    let half = Math.max(size.x / aspect, size.y * 1.12) * 0.55
    current.traverse((mesh) => {
      if (!mesh.isMesh) return
      const m = matrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld).elements
      const p = mesh.geometry.attributes.position
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k)
        const u = m[0] * x + m[4] * y + m[8] * z + m[12]
        const v = m[1] * x + m[5] * y + m[9] * z + m[13]
        half = Math.max(half, Math.abs(u) * 1.1 / aspect, Math.abs(v) * 1.1)
      }
    })
    camera.zoom = camera.top / half
    camera.updateProjectionMatrix()
  }
  function resize() {
    const w = holder.clientWidth,
      h = holder.clientHeight
    if (!w || !h) return
    const aspect = w / h
    // Project the box onto the active camera. Deep boxes in the 3D view can
    // be taller than any single axis, especially on a narrow phone.
    const clicker = id === 'clicker' || id === 'teclado'
    camera.updateMatrixWorld()
    const e = camera.matrixWorldInverse.elements
    const extent = (i) => Math.abs(e[i])*size.x + Math.abs(e[i+4])*size.y + Math.abs(e[i+8])*size.z
    // Leave space for the orbit controls even when a long name is rotated.
    const half =
      id === 'flexi'
        ? Math.max(
            size.x / aspect,
            size.y / aspect,
            size.y * 0.83,
            size.z * 1.12,
            size.x * 0.53,
            (size.z * 0.86) / aspect,
          ) * 0.77
        : clicker
          ? Math.max(extent(0) / aspect, extent(1), size.length() * 0.66) * (w < 490 ? 0.76 : 0.66)
        : anchor
          ? Math.max(anchor.size.x / aspect, anchor.size.y, anchor.size.x * 0.55, 25) * 0.78
          : Math.max(
              Math.max(size.x / aspect, size.y / Math.min(1, aspect), size.z, size.x * 0.6) * 0.73,
              extent(0) / aspect * (w < 490 ? 0.72 : 0.605),
              extent(1) * (h < 390 ? 0.76 : 0.615),
            )
    camera.left = -half * aspect
    camera.right = half * aspect
    camera.top = half
    camera.bottom = -half
    camera.far = Math.max(1e4, 8 * size.length())
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    draw()
  }
  const watch = new ResizeObserver(resize)
  watch.observe(holder)
  orbit.addEventListener('change', draw)
  function show(model, onSize) {
    if (current) {
      scene.remove(current)
      dispose(current)
    }
    const box = new T.Box3().setFromObject(model)
    size = box.getSize(new T.Vector3())
    if (bed) bed.position.z = -size.z / 2 - 0.06
    const group = new T.Group()
    box.getCenter(center)
    group.add(model)
    scene.add(group)
    if (!current || sample) reset()
    current = group
    alignModel()
    resize()
    onSize?.([size.x, size.y, size.z])
    return [size.x, size.y, size.z].map((x) => +x.toFixed(1)).join(' × ') + ' mm'
  }
  let overlay
  return {
    show,
    lowPower: !context || navigator.deviceMemory <= 4,
    draw,
    setOverlay(fn) {
      overlay = fn
      draw()
    },
    project(pt) {
      if (!current) return [0, 0]
      camera.updateMatrixWorld()
      const v = current.localToWorld(new T.Vector3(...pt)).project(camera)
      return [((1 + v.x) * holder.clientWidth) / 2, ((1 - v.y) * holder.clientHeight) / 2]
    },
    setPlan(active, lockFrame = false) {
      orbit.enableRotate = !active
      orbit.enablePan = active && !lockFrame
      if (fixedPlan || lockFrame) {
        fixedPlan = active && lockFrame
        anchor = null
        alignModel()
        resize()
      }
    },
    pick(e, body = false) {
      if (!current) return
      const rect = canvas.getBoundingClientRect()
      const ray = new T.Raycaster()
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (e.clientY - rect.top)) / rect.height,
        ),
        camera,
      )
      const hit = ray.intersectObject(current, true)[0]
      if (hit)
        return body
          ? hit.object.parent.children.indexOf(hit.object)
          : current.worldToLocal(hit.point).toArray()
    },
    reset,
    zoom(f) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * f, 0.3, 8)
      camera.updateProjectionMatrix()
      draw()
    },
    close() {
      done = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      orbit.dispose()
      dispose(current)
      if (bed) for (const mesh of bed.children) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      renderer.dispose()
      renderer.forceContextLoss?.()
    },
  }
}
