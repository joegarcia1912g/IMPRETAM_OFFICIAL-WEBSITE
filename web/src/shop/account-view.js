import { whatsapp as contactUrl } from '../shared/contact.js'
import { esc, i, read } from '../shared/common.js'
import { appBy } from '../tools/catalog.js'
import { quoteHistory } from './account-quotes.js'

const notice = '<p class="acNotice" role="status" data-ac-notice hidden></p>'
const button = (action, label, id = '', style = 'linebtn') =>
  `<button type="button" class="${style}" data-action="${action}" data-id="${esc(id)}">${label}</button>`
const submit = (label) => `<button type="submit" class="btn">${label}</button>`
const input = (name, label, value = '', attrs = '') =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`
const person = (value) =>
  input('name', 'Nombre', value, 'autocomplete="name" maxlength="90" required')
const phone = (value, required = false) =>
  input(
    'phone',
    'Teléfono' + (required ? '' : ' (opcional)'),
    value,
    'type="tel" autocomplete="tel" maxlength="24" ' + (required ? 'required' : ''),
  )
const code = () =>
  input(
    'code',
    'Código de seis dígitos',
    '',
    'inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required',
  )
const password = (key, label, current = false) =>
  input(
    key,
    label,
    '',
    'type="password" minlength="12" maxlength="128" required autocomplete="' +
      (current ? 'current-password' : 'new-password') +
      '"',
  )
const links = [
  ['pedidos', 'ClipboardList', 'Mis pedidos'],
  ['archivos', 'FileBox', 'Mis archivos'],
  ['proyectos', 'FolderOpen', 'Mis diseños'],
  ['favoritos', 'Heart', 'Favoritos'],
]
const shortcuts = () =>
  `<div class="acShortcuts">${links
    .map(
      ([id, icon, label]) => `<a href="#${id}">${i(icon, 21)}${label}${i('ChevronRight', 16)}</a>`,
    )
    .join('')}</div>`

export function staticAccount() {
  return `<section class="acProfile soCard"><h2>En este dispositivo</h2>
    <p>Esta versión pública de IMPRETAM no tiene conexión con el servidor de cuentas. Puedes seguir comprando como invitado por WhatsApp.</p>
    <p>Tus favoritos y diseños se guardan en este navegador. Para llevar un diseño a otra computadora, descarga el proyecto .impretam desde el editor y ábrelo allí.</p>
    ${shortcuts()}<a class="btn" href="#tienda">Seguir en la tienda</a></section>`
}

export function loginView(state, tab, email) {
  const register = tab === 'register',
    otp = tab === 'otp',
    check = tab === 'code'
  const title = register
    ? 'Crear cuenta'
    : check
      ? 'Confirmar código'
      : otp
        ? 'Recibir código'
        : 'Iniciar sesión'
  return `<div class="acGrid">
    <section class="soCard acWelcome"><div class="acEmblem">${i('Boxes', 36)}</div>
      <h2>Tu taller, desde cualquier equipo</h2>
      <p>Consulta tus pedidos, guarda direcciones y lleva tus proyectos a otra computadora.</p>
      ${shortcuts()}<a href="#tienda" class="textbutton">Continuar como invitado ${i('ArrowRight', 16)}</a>
    </section>
    <section class="soCard acLogin">
      <div class="acSwitch">${['login', 'register'].map((mode) => `<button type="button" data-action="${mode}" aria-pressed="${tab === mode}">${mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión'}</button>`).join('')}</div>
      ${notice}<form data-form="${tab}">
      ${register ? person('') : ''}
      ${check ? code() : input('email', 'Correo electrónico', email, 'type="email" required autocomplete="username" maxlength="254"')}
      ${otp || check ? '' : password('password', 'Contraseña' + (register ? ' · 12 caracteres como mínimo' : ''), !register)}
      ${
        otp
          ? '<small>Si es tu primera vez, al confirmar el código se creará una cuenta.</small>'
          : '<label class="acChoice"><input name="claimGuest" type="checkbox"> Vincular los pedidos y archivos de invitado de este navegador a mi cuenta</label>'
      }
      ${submit(title)}</form>
      ${state.otp ? button('otp', check ? 'Pedir otro código' : 'Entrar con un código por correo', '', 'textbutton') : ''}
      ${state.googleClientId ? '<div>' + button('google', 'Continuar con Google') + '</div>' : ''}
      <small>Puedes comprar sin registrarte. Guarda tu contraseña en un lugar seguro.</small>
    </section></div>`
}

function addresses(customer) {
  function editor(a) {
    return `<details class="acAddress"><summary>${a ? esc(a.label) + ' · ' + esc(a.cp) : '+ Agregar dirección'}</summary>
      <form data-form="address">
        ${a ? `<input type="hidden" name="id" value="${esc(a.id)}">` : ''}
        ${input('label', 'Nombre de la dirección', a?.label, 'placeholder="Casa u oficina" maxlength="45" required')}
        ${person(a?.name || customer.name)}${phone(a?.phone || customer.phone, true)}
        ${input('cp', 'Código postal', a?.cp, 'autocomplete="postal-code" pattern="[0-9]{5}" inputmode="numeric" maxlength="5" required')}
        <label>Calle, número, colonia, ciudad y estado<textarea name="address" rows="3" maxlength="220" autocomplete="street-address" required>${esc(a?.address)}</textarea></label>
        ${submit('Guardar como principal')}${a ? button('remove-address', 'Eliminar dirección', a.id, 'textbutton') : ''}
      </form></details>`
  }
  return `<section class="soCard"><h2>Direcciones</h2>
    <p>${customer.addresses.length ? 'La primera dirección se usa como principal.' : 'Guarda una dirección para tu próximo pedido.'}</p>
    ${customer.addresses.map(editor).join('')}${customer.addresses.length < 10 ? editor(null) : ''}</section>`
}

function designs(rows) {
  const local = read('designs', [])
  const mb = (n) => (n / 1e6).toLocaleString('es-MX', { maximumFractionDigits: 2 })
  return `<section class="soCard">
    <h2>Proyectos de mi cuenta</h2>
    <p>${rows.length} de 24 proyectos · ${mb(rows.reduce((n, x) => n + x.bytes, 0))} de 32 MB</p>
    ${rows
      .map(
        (d) => `<article class="acDesign"><strong>${esc(d.name)}</strong>
      <small>${esc(appBy(d.tool)?.name || d.tool)} · ${new Date(d.created).toLocaleDateString('es-MX')}</small>
      <div class="acActions">${button('open', 'Abrir', d.id)}${button('download', 'Descargar', d.id)}${button('remove-design', 'Eliminar', d.id, 'textbutton')}</div>
      </article>`,
      )
      .join('')}
    ${
      local.length
        ? `<form data-form="from-local"><label>Diseño de este navegador
      <select name="uid" required>${local.map((d) => `<option value="${esc(d.uid)}">${esc(d.name)}</option>`).join('')}</select></label>
      ${submit('Guardar una copia en mi cuenta')}</form>`
        : ''
    }
    <label class="acFile">Subir proyecto .impretam · hasta 8 MB
      <input type="file" accept=".impretam" data-project></label>
    <small>Guarda una copia después de editar para conservar los cambios en tu cuenta.</small>
    </section>`
}

export function accountHome({ customer: c, otp, favorites, designs: rows, quotes }, membership) {
  const local = read('fav', [])
  const approved = membership?.approved && membership.expiresAt > Date.now()
  const whatsapp =
    contactUrl() +
    '?text=' +
    encodeURIComponent('Hola, IMPRETAM. Quiero consultar mi solicitud de acceso a mayoreo.')
  return `<section class="soCard acSummary"><div><h2>Hola, ${esc(c.name)}</h2><p>${esc(c.email)}</p></div>
    ${button('logout', 'Cerrar sesión')}</section>${notice}
    ${shortcuts()}
    <div class="acGrid">
      <div class="acColumn">
      <section class="soCard"><h2>Mis datos</h2><form data-form="profile">${person(c.name)}${phone(c.phone)}${submit('Guardar datos')}</form>
      ${
        otp && !c.verified
          ? `<form data-form="otp"><small>Verifica el correo para poder entrar con código.</small>${submit('Verificar mi correo')}</form>
      <form data-form="verify-email" hidden>${code()}${submit('Confirmar correo')}</form>`
          : ''
      }
      ${
        c.hasPassword
          ? `<details><summary>Cambiar contraseña</summary>
        <form data-form="password">${password('current', 'Contraseña actual', true)}${password('password', 'Nueva contraseña · mínimo 12 caracteres')}
        ${password('confirm', 'Repite la nueva contraseña')}${submit('Cambiar contraseña')}</form></details>`
          : ''
      }</section>
      ${addresses(c)}
      <section class="soCard"><h2>Mayoreo</h2>
        <p>${approved ? 'Tienes acceso a precios de mayoreo.' : 'Solicita una revisión de tus compras para activar el mayoreo.'}</p>
        <div class="acActions"><a class="linebtn" href="#mayoreo">Ver mi avance</a>
        ${approved ? '' : button('wholesale', 'Solicitar revisión')}</div>
        <p data-wholesale-result hidden>Recibimos tu solicitud.</p>
        <a class="textbutton" href="${esc(whatsapp)}" target="_blank" rel="noreferrer">Consultar por WhatsApp</a>
      </section>
      </div>
      <div class="acColumn">${quoteHistory(quotes)}${designs(rows)}
      <section class="soCard"><h2>Favoritos</h2>
        <p>${favorites.length} en tu cuenta · ${local.length} en este navegador</p>
        <div class="acActions">${favorites.length ? button('restore-favorites', 'Añadir a este navegador') : ''}
          ${button('save-favorites', 'Guardar los de este navegador')}</div>
      </section></div>
    </div>`
}
