import { quoteOnly } from './shop/pages.js'
import { esc, i } from './shared/common.js'
import { setPhone } from './shared/contact.js'
import './site.css'
let site = null,
  promos = [],
  packs
export const publishedPacks = () => packs
export const homeCategories = () => site?.categories
export async function loadSite() {
  if (quoteOnly) return
  try {
    const r = await fetch('/api/site', {
      headers: { 'X-Impretam': '1' },
      cache: 'no-store',
      signal: AbortSignal.timeout(3500),
    })
    if (!r.ok) return
    const data = await r.json()
    site = data.content
    promos = data.promotions || []
    packs = data.packs
    if (site) setPhone(site.phone)
  } catch {}
}

function banner(slide) {
  return `<article class="publishedBanner">
    <div><h2>${esc(slide.title)}</h2><p>${esc(slide.subtitle)}</p>
    <a href="${esc(slide.href)}">${esc(slide.label)} ${i('ArrowRight', 16)}</a></div>
    ${slide.image ? `<img src="${esc(slide.image)}" alt="">` : ''}
  </article>`
}
export function applySite(page, root) {
  document.querySelector('#announcement')?.remove()
  const notices = [
    site?.announcement,
    ...promos.map((c) => c.title + ' · ' + c.description + ' · Código ' + c.code),
  ].filter(Boolean)
  if (notices.length) {
    const strip = document.createElement('aside')
    strip.id = 'announcement'
    strip.setAttribute('aria-label', 'Anuncios y promociones')
    strip.innerHTML = notices.map((text) => `<a href="#tienda">${esc(text)}</a>`).join('')
    document.querySelector('#bar').before(strip)
  }
  if (!site) return
  document.documentElement.style.setProperty('--accent', site.accent)
  if (site.logo) {
    document.querySelectorAll('.brand .logotipo').forEach((node) => {
      const img = document.createElement('img')
      img.className = 'logotipo'
      img.alt = ''
      img.src = site.logo
      node.replaceWith(img)
    })
  }
  const footer = document.querySelector('#foot .itFoot > div')
  if (footer)
    for (const name of ['instagram', 'facebook'])
      if (site[name])
        footer.insertAdjacentHTML(
          'beforeend',
          `<a href="${esc(site[name])}" target="_blank" rel="noopener noreferrer">${name === 'instagram' ? 'Instagram' : 'Facebook'}</a>`,
        )
  const questions = [...site.faq]
  for (const [k, title] of [
    ['shipping', 'Política de envíos'],
    ['returns', 'Cambios y devoluciones'],
  ]) {
    if (site[k]) questions.push({ question: title, answer: site[k] })
  }
  if (questions.length && page === 'preguntas')
    root
      .querySelector('.wrap')
      ?.insertAdjacentHTML(
        'beforeend',
        questions
          .map(
            (x) =>
              `<details class="publishedPolicy"><summary>${esc(x.question)}</summary><p>${esc(x.answer)}</p></details>`,
          )
          .join(''),
      )
  if (questions.length)
    footer?.insertAdjacentHTML('beforeend', '<a href="#preguntas">Políticas y preguntas</a>')
  if (page && page !== 'inicio') return
  const home = root.querySelector('.directory')
  if (!home) return
  const intro = home.querySelector('.directoryHead')
  intro.querySelector('h1').textContent = site.title
  intro.querySelector('p').textContent = site.subtitle
  const blocks = {
    intro: [intro],
    shop: [home.querySelector('.shopShortcut')],
    tools: [home.querySelector('.chips'), home.querySelector('#content')],
    banners: [],
  }
  if (site.slides.length) {
    let index = 0
    const block = document.createElement('section')
    block.className = 'publishedCarousel'
    const controls =
      site.slides.length > 1
        ? `<div class="bannerControls">${site.slides.map((_, i) => `<button aria-label="Mostrar banner ${i + 1}"></button>`).join('')}</div>`
        : ''
    block.innerHTML = banner(site.slides[0]) + controls
    const buttons = block.querySelectorAll('button')
    function show(n) {
      index = (n + site.slides.length) % site.slides.length
      block.firstElementChild.outerHTML = banner(site.slides[index])
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === index)))
    }
    buttons.forEach((b, n) => {
      b.setAttribute('aria-pressed', String(n === 0))
      b.onclick = () => show(n)
    })
    block.onkeydown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        show(index + (e.key === 'ArrowRight' ? 1 : -1))
        buttons[index]?.focus()
      }
    }
    blocks.banners.push(block)
  }
  for (const [k, nodes] of Object.entries(blocks))
    for (const node of nodes) if (node) node.hidden = !site.sections.includes(k)
  for (const k of site.sections) for (const el of blocks[k] || []) if (el) home.append(el)
}
