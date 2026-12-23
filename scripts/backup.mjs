import { database } from '../server/database.mjs'

const { DB } = database()
try {
  const { path } = await DB.snapshot()
  console.log('Copia privada verificada y guardada en ' + path)
} finally {
  DB.close()
}
