import { query } from './db'
import { igdb, igdbConfigured } from './igdb'
import { normTitle } from './psDeals'
import { XBOX_FRESH_HOURS } from './xboxStore'
import { NINTENDO_FRESH_HOURS } from './nintendoStore'

// Critic scores for PlayStation, Xbox and Nintendo deals (Steam deals already carry Steam's Metacritic score).
// From IGDB's critic rating (the average of professional reviews IGDB collects; free, the IGDB access we already
// have). Matched by exact game name, 50 names per request, refreshed nightly for new deals and every 30 days after.
// A name IGDB can't score is saved as "no score" so it isn't asked again for 30 days.
const MIN_REVIEWS = 3

async function wanted(limit) {
  const { rows } = await query(
    `WITH names AS (
       SELECT name FROM ps_store_offers WHERE kind = 'FULL_GAME' AND discount_pct > 0
       UNION SELECT name FROM xbox_store WHERE discount_pct > 0 AND deal_seen_at > now() - interval '${XBOX_FRESH_HOURS} hours'
       UNION SELECT name FROM nintendo_store WHERE discount_pct > 0 AND deal_seen_at > now() - interval '${NINTENDO_FRESH_HOURS} hours')
     SELECT name FROM names LIMIT 40000`)
  const seen = new Map((await query(`SELECT norm FROM critic_scores WHERE fetched_at > now() - interval '30 days'`)).rows.map(r => [r.norm, true]))
  const out = new Map()
  for (const { name } of rows) {
    const clean = String(name).replace(/[™®©]/g, '').replace(/\s*[-–:]?\s*(nintendo switch( 2)?( edition)?|ps4\s*(&|and)\s*ps5|ps5\s*(&|and)\s*ps4|ps[45]|xbox one|xbox series x\|?s?)\s*$/i, '').trim()
    const norm = normTitle(clean)
    if (norm && !seen.has(norm) && !out.has(norm)) out.set(norm, clean)
    if (out.size >= limit) break
  }
  return [...out.entries()]
}

export async function refreshCriticScores({ limit = 3000, batch = 50, delayMs = 300 } = {}) {
  if (!igdbConfigured()) return { checked: 0, scored: 0, error: 'IGDB not set up' }
  const todo = await wanted(limit)
  let scored = 0
  for (let i = 0; i < todo.length; i += batch) {
    const part = todo.slice(i, i + batch)
    const list = part.map(([, n]) => `"${n.replace(/["\\]/g, ' ')}"`).join(',')
    const rows = await igdb('games', `fields name, aggregated_rating, aggregated_rating_count; where name = (${list}) & aggregated_rating_count >= ${MIN_REVIEWS}; limit 500;`).catch(() => null)
    if (!rows) continue
    const best = new Map()
    for (const g of rows) {
      const k = normTitle(g.name)
      if (!best.has(k) || (g.aggregated_rating_count || 0) > best.get(k).aggregated_rating_count) best.set(k, g)
    }
    for (const [norm] of part) {
      const g = best.get(norm)
      if (g) scored++
      await query(`INSERT INTO critic_scores (norm, score, reviews, fetched_at) VALUES ($1, $2, $3, now())
                   ON CONFLICT (norm) DO UPDATE SET score = EXCLUDED.score, reviews = EXCLUDED.reviews, fetched_at = now()`,
        [norm, g ? Math.round(g.aggregated_rating) : null, g ? g.aggregated_rating_count : null])
    }
    await new Promise(r => setTimeout(r, delayMs))
  }
  return { checked: todo.length, scored }
}

// norm → score for the given game names (only ones with a score)
export async function criticScoresFor(names) {
  const norms = [...new Set(names.map(normTitle).filter(Boolean))]
  if (!norms.length) return new Map()
  const { rows } = await query(`SELECT norm, score FROM critic_scores WHERE score IS NOT NULL AND norm = ANY($1::text[])`, [norms]).catch(() => ({ rows: [] }))
  return new Map(rows.map(r => [r.norm, Number(r.score)]))
}
