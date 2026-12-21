import { database } from './database.mjs'
const { DB } = database()
console.log((await DB.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(r=>r.name))
DB.close()
