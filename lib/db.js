import { Pool } from 'pg'
import { MIGRATIONS } from './schema'

// One pool per server process (kept across hot reloads in development).
const g = globalThis
export function getPool() {
  if (!process.env.DATABASE_URL) return null
  g.__nerdcredPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 })
  return g.__nerdcredPool
}

// Postgres already turns jsonb into JS values, and a saved text value (like a device id) comes back as a plain
// string. Only parse strings that are still JSON text, never a value that's already been read.
export const fromJsonb = v => {
  if (typeof v !== 'string') return v
  try { return JSON.parse(v) } catch { return v }
}

export function dbConfigured() {
  return Boolean(process.env.DATABASE_URL)
}

async function migrate(pool) {
  const client = await pool.connect()
  try {
    // Only one process migrates at a time
    await client.query('SELECT pg_advisory_lock(424242)')
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      id integer PRIMARY KEY, name text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`)
    const { rows } = await client.query('SELECT id FROM schema_migrations')
    const done = new Set(rows.map(r => r.id))
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue
      await client.query('BEGIN')
      try {
        await client.query(m.sql)
        await client.query('INSERT INTO schema_migrations (id, name) VALUES ($1, $2)', [m.id, m.name])
        await client.query('COMMIT')
        console.log(`[db] applied migration ${m.id}: ${m.name}`)
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock(424242)').catch(() => {})
    client.release()
  }
}

// Runs pending migrations once per process, then returns the pool.
export async function db() {
  const pool = getPool()
  if (!pool) throw new Error('DATABASE_URL is not set')
  g.__nerdcredMigrated ??= migrate(pool).catch(err => {
    g.__nerdcredMigrated = undefined
    throw err
  })
  await g.__nerdcredMigrated
  return pool
}

export async function query(text, params) {
  const pool = await db()
  return pool.query(text, params)
}
