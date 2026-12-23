import { $, read, store, toast, download } from '../shared/common.js'
import { currentMembership, loadCatalogPrices } from '../catalog/catalog-pricing.js'
import { packProject, readProject, openProject } from '../editor/project-file.js'
import { api, getSession, items, save, session } from './session.js'
import { accountHome, loginView, staticAccount } from './account-view.js'
import './account.css'

async function google(host, clientId, callback) {
  if (!window.google?.accounts?.id) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = resolve
      script.onerror = () => reject(Error('No pudimos conectar con Google. Prueba con tu correo.'))
      document.head.append(script)
    })
  }
  const login = window.google.accounts.id
  login.initialize({ client_id: clientId, callback: ({ credential }) => callback(credential) })
  host.replaceChildren()
  login.renderButton(host, { type: 'standard', size: 'large', locale: 'es' })
}

export async function mountAccount(root, key, staticSite) {
  if (staticSite || location.protocol === 'file:') {
    root.innerHTML = staticAccount()
    return
  }
  let state = await api('account')
  let tab = key === 'registro' ? 'register' : 'login'
  let busy = false,
    challenge,
    email = ''
  function render() {
    const membership = currentMembership()
    const content = state.customer
      ? accountHome(state, membership?.account === state.customer.id ? membership : null)
      : loginView(state, tab, email)
    root.innerHTML = `<div class="acProfile">${content}</div>`
  }
  function message(text, error = false) {
    const node = $('[data-ac-notice]', root)
    if (!node) return
    node.hidden = !text
    node.classList.toggle('acError', error)
    node.textContent = text
    if (text) node.scrollIntoView({ block: 'nearest' })
  }
  async function run(task, trigger) {
    if (busy || !root.isConnected) return
    busy = true
    message('')
    if (trigger) trigger.disabled = true
    root.setAttribute('aria-busy', 'true')
    try {
      await task()
    } catch (error) {
      message(error.message || 'No pudimos completar la solicitud.', true)
    } finally {
      busy = false
      root.removeAttribute('aria-busy')
      if (trigger) trigger.disabled = false
    }
  }
  async function refresh(note, changed = false) {
    if (changed) store('account-change', Date.now())
    await Promise.all([getSession(true), changed && loadCatalogPrices()])
    state = await api('account')
    challenge = undefined
    if (!root.isConnected) return
    render()
    if (note) message(note)
  }
  async function access(mode, payload) {
    const claim = !!$('[name="claimGuest"]', root)?.checked
    const previous = session?.account
    const cart = claim && !session?.customer ? items() : []
    await api('account/' + mode, { ...payload, claimGuest: claim })
    if (location.hash === '#cuenta/registro') history.replaceState(history.state, '', '#cuenta')
    await refresh('Sesión iniciada.', true)
    if (cart.length && previous && session?.customer) {
      const existing = items()
      save([...existing, ...cart.filter((row) => !existing.some((other) => other.id === row.id))])
      store('carrito.' + previous, [])
    }
  }
  async function upload(file) {
    if (!file || file.size > 8000000) throw Error('Elige un proyecto .impretam de hasta 8 MB.')
    await readProject(file)
    const data = await api('account/design', file)
    await refresh(
      data.duplicate ? 'Ese proyecto ya está en tu cuenta.' : 'Proyecto guardado en tu cuenta.',
    )
  }
  root.onsubmit = (event) => {
    event.preventDefault()
    const form = event.target,
      mode = form.dataset.form
    const values = Object.fromEntries(new FormData(form))
    run(async () => {
      if (mode === 'login' || mode === 'register') return access(mode, values)
      if (mode === 'code') return access('code', { challenge, code: values.code })
      if (mode === 'otp') {
        email = values.email || state.customer.email
        challenge = (await api('account/otp', { email })).challenge
        if (!state.customer) {
          tab = 'code'
          render()
        } else {
          form.hidden = true
          $('[data-form="verify-email"]', root).hidden = false
        }
        message('Enviamos un código a ' + email + '. Vence en 10 minutos.')
        $('[name="code"]', root)?.focus()
        return
      }
      if (mode === 'from-local') {
        const saved = read('designs', []).find((item) => item.uid === values.uid)
        if (!saved) throw Error('Elige un diseño guardado en este navegador.')
        return upload(await packProject(saved))
      }
      if (mode === 'verify-email') values.challenge = challenge
      if (mode === 'password' && values.password !== values.confirm)
        throw Error('Las contraseñas no coinciden.')
      delete values.confirm
      await api('account/' + mode, values)
      await refresh(
        {
          profile: 'Datos guardados.',
          address: 'Dirección guardada como principal.',
          password: 'Contraseña actualizada. Cerramos las demás sesiones.',
          'verify-email': 'Correo verificado.',
        }[mode],
      )
    }, event.submitter)
  }
  root.onchange = (event) => {
    const file = event.target.files?.[0]
    if (file && event.target.matches('[data-project]')) {
      event.target.value = ''
      run(() => upload(file))
    }
  }
  root.onclick = (event) => {
    const button = event.target.closest('button[data-action]')
    if (!button || busy) return
    const { action, id } = button.dataset
    if (['login', 'register', 'otp'].includes(action)) {
      email = $('[name=email]', root)?.value || email
      tab = action
      render()
      return
    }
    run(async () => {
      if (action === 'google')
        return google(button.parentElement, state.googleClientId, (credential) =>
          run(() => access('google', { credential })),
        )
      if (action === 'logout') {
        await api('account/logout', {})
        tab = 'login'
        email = ''
        state = { customer: null }
        render()
        await refresh('Sesión cerrada.', true)
      }
      if (['remove-address', 'remove-design', 'remove-quote'].includes(action)) {
        const what =
          action === 'remove-address'
            ? 'esta dirección'
            : action === 'remove-quote'
              ? 'esta cotización'
              : 'este proyecto'
        if (!confirm('¿Eliminar ' + what + ' de tu cuenta?')) return
        await api('account/' + action, { id })
        await refresh('Se eliminó de tu cuenta.')
      }
      if (action === 'save-favorites') {
        const favorites = read('fav', [])
        if (
          state.favorites.some((x) => !favorites.includes(x)) &&
          !confirm('¿Reemplazar los favoritos de tu cuenta con los de este dispositivo?')
        )
          return
        await api('account/favorites', { favorites })
        await refresh('Favoritos guardados en tu cuenta.')
      }
      if (action === 'restore-favorites') {
        if (!store('fav', [...new Set([...read('fav', []), ...state.favorites])]))
          throw Error('Habilita el almacenamiento en este navegador.')
        render()
        message('Tus favoritos también están disponibles en este dispositivo.')
      }
      if (action === 'open' || action === 'download') {
        const project = state.designs.find((item) => item.id === id)
        const name = project.name.replace(/[\\/:*?"<>|]/g, '_') + '.impretam'
        const file = await api('account/design/' + id, null, true)
        if (action === 'open') await openProject(new File([file], name))
        else download(file, name)
      }
      if (action === 'wholesale') {
        await api('activity', { type: 'wholesale' })
        button.hidden = true
        $('[data-wholesale-result]', root).hidden = false
        toast('Solicitud registrada.')
      }
    }, button)
  }
  render()
}
