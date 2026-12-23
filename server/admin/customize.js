import { bind, esc, icon, table, empty } from './ui.js'

const names = {
  banners: 'Banners',
  intro: 'Encabezado y buscador',
  shop: 'Accesos a la tienda',
  tools: 'Herramientas',
}
const label = (name, title, value, multi = false) =>
  `<label class="field">${title}${multi ? `<textarea name="${name}" rows="4">${esc(value)}</textarea>` : `<input type="text" name="${name}" value="${esc(value)}">`}</label>`
const imageEditor = (k, url) =>
  `<div class="toolbar">${url ? `<img class="bannerThumb" alt="Imagen seleccionada" src="${esc(url)}"><button type="button" class="link" data-clear="${k}">Quitar</button>` : ''}<label class="field">Subir imagen<input type="file" accept=".png,.jpg,.jpeg,.webp" data-photo="${k}"></label></div>`
export async function customize(ctx) {
  const { root, quick, api, confirm, refresh, toast } = ctx
  const { revision, live, content: s, history, categories } = await api('site/get')
  quick.innerHTML = `<button class="btn" data-action="save">${icon('Save')} Guardar borrador</button><button class="btn primary" data-action="publish">${icon('Globe')} Publicar cambios</button>`
  const positions = [...s.sections, ...Object.keys(names).filter((id) => !s.sections.includes(id))]
  const current = s.categories.length ? s.categories : categories.slice(0, 3).map((c) => c.id)
  const catOrder = [
    ...current,
    ...categories.map((c) => c.id).filter((id) => !current.includes(id)),
  ].filter((id) => categories.some((c) => c.id === id))
  s.categories = current.filter((id) => catOrder.includes(id))
  const values = (array, k, v) => array.map((x) => x[k]).includes(v)
  const order = (type, ids, enabled, name) =>
    ids
      .map(
        (
          k,
          i,
        ) => `<div class="toolbar between"><label><input type="checkbox" data-toggle="${type}" value="${esc(k)}" ${enabled.includes(k) ? 'checked' : ''}> ${esc(name(k))}</label><span class="toolbar">
    <button class="icon" data-move="${type}" data-pos="${i}" data-step="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${icon('ArrowUp', 16)}</button>
    <button class="icon" data-move="${type}" data-pos="${i}" data-step="1" aria-label="Bajar" ${i + 1 === ids.length ? 'disabled' : ''}>${icon('ArrowDown', 16)}</button></span></div>`,
      )
      .join('')
  function preview() {
    const logo = s.logo
      ? `<img src="${esc(s.logo)}" alt="Logotipo" style="height:42px;width:auto">`
      : ''
    const parts = {
      banners: s.slides
        .map(
          (x) =>
            `<div class="hero" style="background:${s.accent}">${x.image ? `<img src="${esc(x.image)}" alt="">` : ''}<h2>${esc(x.title)}</h2><span>${esc(x.subtitle)}</span><b>${esc(x.label)} →</b></div>`,
        )
        .join(''),
      intro: `<h2>${esc(s.title)}</h2><p>${esc(s.subtitle)}</p>`,
      shop: `<div class="preview-links">${s.categories.map((id) => '<span>' + esc(categories.find((c) => c.id === id)?.label) + '</span>').join('')}</div>`,
      tools:
        '<div class="preview-links"><span>Herramientas 3D</span><span>Visor</span><span>Calculadoras</span></div>',
    }
    root.querySelector('.previewCanvas').innerHTML =
      `<div class="toolbar">${logo}<b>IMPRETAM</b></div>${s.announcement ? '<b>' + esc(s.announcement) + '</b>' : ''}${s.sections.map((id) => parts[id]).join('')}`
  }
  function draw() {
    const expanded = new Set([...root.querySelectorAll('details[open]')].map((d) => d.dataset.id))
    const detail = (id, title, body) =>
      `<details class="card" data-id="${id}" ${expanded.has(id) || (!root.querySelector('details') && id === 'main') ? 'open' : ''}><summary>${title}</summary><div class="stack">${body}</div></details>`
    root.innerHTML = `<div class="split"><div class="stack">
      ${detail(
        'main',
        'Apariencia y textos',
        label('title', 'Título de inicio', s.title) +
          label('subtitle', 'Descripción', s.subtitle) +
          label('announcement', 'Anuncio en la parte superior', s.announcement) +
          `<label class="field">Color de marca<input type="color" name="accent" value="${s.accent}"></label><b>Logotipo</b>${imageEditor('logo', s.logo)}`,
      )}
      ${detail('order', 'Secciones y accesos', `<p>Activa y ordena los bloques de inicio.</p>${order('sections', positions, s.sections, (k) => names[k])}<h3>Categorías de inicio</h3>${order('categories', catOrder, s.categories, (k) => categories.find((c) => c.id === k)?.label)}<p>Los productos destacados se eligen desde Productos.</p>`)}
      ${detail(
        'slides',
        'Banners y carrusel',
        s.slides
          .map(
            (
              x,
              i,
            ) => `<div class="card stack" data-slide="${i}"><div class="toolbar between"><b>Banner ${i + 1}</b><button class="link danger" data-delete-slide="${i}">Quitar</button></div>
      ${label('title', 'Encabezado', x.title)}${label('subtitle', 'Texto', x.subtitle)}${imageEditor(i, x.image)}
      <div class="two">${label('label', 'Botón', x.label)}${label('href', 'Destino interno', x.href)}</div></div>`,
          )
          .join('') + '<button class="btn" data-add-slide>+ Agregar banner</button>',
      )}
      ${detail('social', 'Redes y contacto', label('phone', 'WhatsApp con código de país', s.phone) + label('instagram', 'URL de Instagram', s.instagram) + label('facebook', 'URL de Facebook', s.facebook))}
      ${detail('help', 'Preguntas y políticas', label('shipping', 'Política de envíos', s.shipping, true) + label('returns', 'Cambios y devoluciones', s.returns, true) + s.faq.map((f, i) => `<div class="stack" data-faq="${i}">${label('question', 'Pregunta', f.question)}${label('answer', 'Respuesta', f.answer, true)}<button class="link" data-delete-faq="${i}">Quitar pregunta</button></div>`).join('') + '<button class="btn" data-add-faq>+ Agregar pregunta</button>')}
      ${detail(
        'history',
        'Versiones anteriores',
        table(
          ['Fecha', 'Estado', ''],
          history.map((v) => [
            new Date(v.created).toLocaleString('es-MX'),
            v.id === live ? 'Publicada' : v.published ? 'Anterior' : 'Borrador',
            `<button class="link" data-restore="${v.id}">Restaurar</button>`,
          ]),
        ),
      )}
      </div><div class="card stack"><div class="toolbar between"><h2>Vista previa</h2><span class="badge">${revision === live ? (live ? 'Publicada' : 'Inicial') : 'Borrador'}</span></div><div class="previewCanvas stack"></div>
      <small>Vista aproximada de inicio. Los cambios se muestran en la tienda conectada al servidor al publicar.</small></div></div>`
    preview()
    root.oninput = (e) => {
      const el = e.target
      if (!el.name) return
      const slide = el.closest('[data-slide]'),
        faq = el.closest('[data-faq]')
      const object = slide ? s.slides[slide.dataset.slide] : faq ? s.faq[faq.dataset.faq] : s
      object[el.name] = el.value
      preview()
    }
    root.querySelectorAll('[data-toggle]').forEach(
      (el) =>
        (el.onchange = () => {
          const k = el.dataset.toggle
          s[k] = Array.from(
            root.querySelectorAll('[data-toggle="' + k + '"]:checked'),
            (x) => x.value,
          )
          preview()
        }),
    )
    bind(root, '[data-move]', (b) => {
      const k = b.dataset.move,
        a = k === 'sections' ? positions : catOrder
      const i = Number(b.dataset.pos),
        j = i + Number(b.dataset.step)
      ;[a[i], a[j]] = [a[j], a[i]]
      s[k] = a.filter((id) => s[k].includes(id))
      draw()
    })
    bind(root, '[data-add-slide]', () => {
      s.slides.push({
        title: 'Novedades',
        subtitle: '',
        label: 'Ver tienda',
        href: '#tienda',
        image: '',
      })
      draw()
    })
    bind(root, '[data-add-faq]', () => {
      s.faq.push({ question: '', answer: '' })
      draw()
    })
    bind(root, '[data-delete-slide]', (b) => {
      s.slides.splice(+b.dataset.deleteSlide, 1)
      draw()
    })
    bind(root, '[data-delete-faq]', (b) => {
      s.faq.splice(+b.dataset.deleteFaq, 1)
      draw()
    })
    const setImage = (i, url) => {
      if (i === 'logo') s.logo = url
      else s.slides[+i].image = url
      draw()
    }
    bind(root, '[data-clear]', (b) => setImage(b.dataset.clear, ''))
    root.querySelectorAll('[data-photo]').forEach(
      (el) =>
        (el.onchange = async () => {
          const f = el.files[0]
          if (!f) return
          el.disabled = true
          try {
            const result = await api('products/upload', f, { name: f.name })
            const image = [...result.assets, ...result.duplicates].find((a) => a.type === 'photo')
            if (!image) throw Error('Usa una imagen PNG, JPG o WebP.')
            setImage(el.dataset.photo, '/api/product-photo/' + image.id)
          } catch (err) {
            toast(err.message)
            el.disabled = false
          }
        }),
    )
    bind(root, '[data-restore]', async (b) => {
      if (
        !(await confirm(
          'Se recuperará como borrador para que lo revises antes de publicar. ¿Continuar?',
        ))
      )
        return
      await api('site/restore', { revision, id: Number(b.dataset.restore) })
      toast('Borrador recuperado')
      refresh()
    })
  }
  draw()
  bind(quick, '[data-action]', async (b) => {
    const action = b.dataset.action
    if (action === 'publish' && !(await confirm('¿Publicar estos cambios en la tienda conectada?')))
      return
    await api('site/' + action, { content: s, revision })
    toast(action === 'publish' ? 'Cambios publicados' : 'Borrador guardado')
    refresh()
  })
}
