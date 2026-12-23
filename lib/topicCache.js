import { query } from './db'

// Postgres already turns jsonb into JS values, and a saved text value (like a device id) comes back as a plain
// string. Only parse strings that are still JSON text, never a value that's already been read.
const fromJsonb = v => {
  if (typeof v !== 'string') return v
  try { return JSON.parse(v) } catch { return v }
}

// Shared cache for answers from outside services, saved by TOPIC (a series, a studio, a genre), not by person:
// the first member who needs "games in the Metal Gear series" fetches it from IGDB, everyone after gets it instantly.
// Two layers: this server's memory (fastest) and the topic_cache table (survives deploys). Swappable for Redis later.
const mem = new Map()

export async function topicCached(key, ttlMs, fn) {
  const now = Date.now()
  const m = mem.get(key)
  if (m && now - m.at < ttlMs) return m.value
  try {
    const { rows: [r] } = await query('SELECT value, fetched_at FROM topic_cache WHERE key = $1', [key])
    if (r && now - new Date(r.fetched_at).getTime() < ttlMs) {
      const value = fromJsonb(r.value)
      mem.set(key, { at: new Date(r.fetched_at).getTime(), value })
      return value
    }
  } catch (err) { console.error('[topic-cache] read failed', err.message) }
  const value = await fn()
  mem.set(key, { at: now, value })
  query(`INSERT INTO topic_cache (key, value, fetched_at) VALUES ($1, $2, now())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, fetched_at = now()`, [key, JSON.stringify(value)])
    .catch(err => console.error('[topic-cache] write failed', err.message))
  return value
}

export const _clearTopicMemory = () => mem.clear()   // tests
