import { expect } from './responses.js'

export async function subscribe(db, input) {
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  expect(input.consent === true, 'Confirma que deseas recibir correos de IMPRETAM.')
  expect(email.length <= 254 && /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email),
    'Revisa tu correo electrónico.')
  await db.prepare('INSERT INTO newsletter(email,consent_at,consent_version) VALUES (?,?,?) ON CONFLICT(email) DO NOTHING')
    .bind(email, Date.now(), 'novedades-promociones-v1').run()
  return { accepted: true }
}
