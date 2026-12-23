import { DatabaseSync, backup } from 'node:sqlite'
import { mkdirSync, readFileSync, readdirSync, openSync, closeSync, unlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { starter } from '../web/src/shared/tariff.js'

const defaultFile = fileURLToPath(new URL('../.data/impretam.sqlite', import.meta.url))
export function database(file = process.env.IMPRETAM_DB || defaultFile, backupDir = process.env.IMPRETAM_BACKUPS || join(homedir(), 'IMPRETAM-respaldos')) {
  if (file !== ':memory:') mkdirSync(dirname(file), {recursive:true, mode:0o700})
  const db = new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
  try {
    db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)')
    const dir = new URL('../drizzle/', import.meta.url)
    for (const name of readdirSync(dir).filter(n => n.endsWith('.sql')).sort()) {
      if (db.prepare('SELECT name FROM migrations WHERE name=?').get(name)) continue
      db.exec(readFileSync(new URL(name, dir), 'utf8'))
      db.prepare('INSERT INTO migrations VALUES (?)').run(name)
    }
    db.prepare('INSERT OR IGNORE INTO settings(key,config) VALUES (?,?)').run('rates', JSON.stringify(starter))
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    db.close()
    throw e
  }
  function query(statement, values = []) {
    function execute() {
      const rows = statement.columns().length > 0
      if (rows) {
        const results = statement.all(...values).map((row) => ({ ...row }))
        return { success: true, results, meta: { changes: 0 } }
      }
      const { changes, lastInsertRowid } = statement.run(...values)
      return { success: true, results: [], meta: { changes, last_row_id: lastInsertRowid } }
    }
    return {
      bind(...input) {
        return query(statement, input)
      },
      async first(key) {
        const row = statement.get(...values)
        return !row ? null : key == null ? { ...row } : row[key]
      },
      async run() {
        return execute()
      },
      async all() {
        return execute()
      },
      execute,
    }
  }
  let copying = false
  const DB = {
    async snapshot() {
      if (copying) throw Error('Ya se está preparando una copia.')
      mkdirSync(backupDir, { recursive: true, mode: 0o700 })
      const stamp = new Date().toISOString().slice(0,19).replaceAll(':','-')
      const path = resolve(backupDir, 'impretam-' + stamp + '-' + randomUUID().slice(0,8) + '.sqlite')
      closeSync(openSync(path, 'wx', 0o600))
      copying = true
      try {
        await backup(db, path)
        const copy = new DatabaseSync(path, {readOnly:true})
        try {
          if (copy.prepare('PRAGMA quick_check').get().quick_check !== 'ok') throw Error('Respaldo incompleto.')
        } finally { copy.close() }
        return {path}
      } catch (err) {
        unlinkSync(path)
        throw err
      } finally {
        copying = false
      }
    },
    prepare(sql) {
      return query(db.prepare(sql))
    },
    async batch(all) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const results = all.map((stmt) => stmt.execute())
        db.exec('COMMIT')
        return results
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
    close() {
      db.close()
    },
  }
  const BUCKET = {
    async put(key, data) {
      db.prepare('INSERT INTO attachments(key,body) VALUES (?,?)').run(key, new Uint8Array(data))
    },
    async get(key) {
      return db.prepare('SELECT body FROM attachments WHERE key=?').get(key) ?? null
    },
    async delete(key) {
      db.prepare('DELETE FROM attachments WHERE key=?').run(key)
    },
  }
  return { DB, BUCKET }
}
