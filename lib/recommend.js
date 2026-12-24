import { COMPLETE_BONUS } from './topTrophy'
import { query } from './db'
import { artFor, steamArt } from './art'
import { ensurePopularPool, money, toArray } from './store'

// Picks per Next up tab (shown as a sideways-scrolling row)
export const PER_TAB = 12

// Database-only recommendations (the AI version is parked in docs/FOLLOWUPS.md).
// Three kinds: almost there (closest to 100%), finish the series, because you play <genre>.

const ROMAN = /^(ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)$/
const STOP = new Set(['of', 'the', 'and', 'in', 'to', 'for'])
const IGNORED_GENRES = new Set(['Free to Play', 'Free To Play', 'Early Access'])

// "Mega Man 11" / "Mega Man X Legacy Collection" / "Mega Man: Battle Network" -> "mega man"
export function seriesKey(name) {
  let n = String(name || '').toLowerCase().replace(/[™®©]/g, '').replace(/^the\s+/, '')
  n = n.split(/:|\s[-–—]\s/)[0].trim()
  const words = n.split(/\s+/).filter(Boolean)
  const cut = words.findIndex((w, i) => i > 0 && (/^\d+$/.test(w) || ROMAN.test(w)))
  // first two words ("call of duty": three, when the 2nd is a little word), stopping early at a number
  const take = STOP.has(words[1]) ? 3 : 2
  return words.slice(0, Math.min(take, cut > 0 ? cut : words.length)).join(' ')
}
// The series a game belongs to: IGDB's franchise when we have it (exact, every platform), else a guess from the name
export function seriesFor(g) {
  const m = g.meta_series || g.metaSeries
  if (m) return String(m).toLowerCase().replace(/[™®©]/g, '').trim()
  return seriesKey(g.name)
}
// Proper display name for a series key, preferring IGDB's spelling
export function seriesName(key, games = []) {
  const m = games.map(g => g.meta_series || g.metaSeries).find(x => x && String(x).toLowerCase().trim() === key)
  return m || titleCase(key)
}
const titleCase = s => s.replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
export const gameHref = (platform, externalId) => `/game/${platform}/${encodeURIComponent(externalId)}`

function priceTag(s) {
  if (!s) return null
  if (s.is_free) return { text: 'Free', discount: 0 }
  if (s.price_final == null) return null
  const pct = Number(s.discount_pct) || 0
  return { text: money(Number(s.price_final), s.currency), was: pct ? money(Number(s.price_initial), s.currency) : null, discount: pct }
}

export async function recommendationsFor(userId) {
  ensurePopularPool()   // background; picks improve on the next visit if it was stale
  const [libRes, genreRes] = await Promise.all([
    query(`SELECT p.game_id, p.name, p.platform, g.external_id, p.icon_url, p.total, p.unlocked, ug.playtime_minutes,
                  (SELECT series FROM game_meta WHERE game_id = p.game_id) AS meta_series,
                  (SELECT coalesce(sum(achievement_cred(a.global_percent)), 0) FROM achievements a
                   WHERE a.game_id = p.game_id AND NOT EXISTS (
                     SELECT 1 FROM user_achievements ua WHERE ua.user_id = p.user_id AND ua.achievement_id = a.id)
                  ) AS remaining_cred,
                  (SELECT coalesce(sum(achievement_cred(a.global_percent)), 0) FROM achievements a
                   JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = p.user_id
                   WHERE a.game_id = p.game_id) AS earned_cred
           FROM user_game_progress p
           JOIN games g ON g.id = p.game_id
           JOIN user_games ug ON ug.user_id = p.user_id AND ug.game_id = p.game_id
           WHERE p.user_id = $1`, [userId]),
    query(`SELECT genre, sum(greatest(ug.playtime_minutes, 1)) AS minutes
           FROM user_games ug JOIN games g ON g.id = ug.game_id AND g.platform = 'steam'
           JOIN steam_store s ON s.appid = g.external_id, unnest(s.genres) AS genre
           WHERE ug.user_id = $1 GROUP BY genre ORDER BY minutes DESC`, [userId]),
  ])
  const lib = libRes.rows.map(r => ({ ...r, total: Number(r.total), unlocked: Number(r.unlocked),
    remaining: Number(r.remaining_cred), earned: Number(r.earned_cred), playtime: Number(r.playtime_minutes) }))
  const ownedSteam = lib.filter(g => g.platform === 'steam').map(g => g.external_id)
  const unfinished = g => g.total > 0 && g.unlocked < g.total
  const item = (g, extra) => ({
    id: `${g.platform}:${g.external_id}`, gameName: g.name, platform: g.platform,
    href: gameHref(g.platform, g.external_id), art: artFor(g.platform, g.external_id, g.icon_url), ...extra,
  })

  // 1. Almost there: started, closest to 100%
  const almost = lib.filter(g => unfinished(g) && g.unlocked > 0)
    .sort((a, b) => b.unlocked / b.total - a.unlocked / a.total || b.playtime - a.playtime)
    .slice(0, PER_TAB)
    .map(g => {
      const left = g.total - g.unlocked
      return item(g, {
        tag: g.unlocked / g.total >= 0.75 ? 'Almost there' : 'Keep going',
        reason: `You're ${left} achievement${left === 1 ? '' : 's'} from 100%`,
        cred: g.remaining + COMPLETE_BONUS,
      })
    })

  // 2. Series: groups of 2+ owned games sharing a series name
  const groups = new Map()
  for (const g of lib) {
    const k = seriesFor(g)
    if (k.length < 4) continue
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(g)
  }
  const series = [...groups.entries()].filter(([, gs]) => gs.length >= 2)
    .map(([key, games]) => {
      const done = games.filter(g => g.total > 0 && g.unlocked === g.total).length
      return { key, name: seriesName(key, games), games, done, cred: games.reduce((s, g) => s + g.earned + (g.total && g.unlocked === g.total ? 100 : 0), 0) }
    })
    .sort((a, b) => b.games.length - a.games.length || b.cred - a.cred)

  const pool = await query(
    `SELECT appid, name, genres, is_free, currency, price_initial, price_final, discount_pct, popular_rank
     FROM steam_store WHERE name IS NOT NULL AND NOT adult AND NOT (appid = ANY($1::text[]))`, [ownedSteam])
  const notOwned = pool.rows.map(r => ({ ...r, genres: toArray(r.genres) }))

  const seriesPicks = []
  const used = new Set(almost.map(a => a.id))
  for (const s of series) {
    if (seriesPicks.length >= PER_TAB) break
    const missing = notOwned.find(p => seriesKey(p.name) === s.key)
    if (missing) {
      seriesPicks.push({
        id: `steam:${missing.appid}`, gameName: missing.name, platform: 'steam', href: gameHref('steam', missing.appid),
        art: steamArt(missing.appid), tag: 'Missing from your set',
        reason: `You own ${s.games.length} ${s.name} games — this one isn't in your library`,
        price: priceTag(missing), series: s.name,
      })
      continue
    }
    const next = s.games.filter(unfinished).filter(g => !used.has(`${g.platform}:${g.external_id}`))
      .sort((a, b) => b.unlocked / b.total - a.unlocked / a.total)[0]
    if (next) {
      used.add(`${next.platform}:${next.external_id}`)
      seriesPicks.push(item(next, {
        tag: 'Finish the series',
        reason: `${s.done} of ${s.games.length} ${s.name} games done — this one's next`,
        cred: next.remaining + COMPLETE_BONUS, series: s.name,
      }))
    }
  }

  // 3. Genre: your biggest genre by playtime -> most-played Steam games in it you don't own
  const genres = genreRes.rows.filter(r => !IGNORED_GENRES.has(r.genre))
  const totalMin = genres.reduce((s, r) => s + Number(r.minutes), 0)
  let genre = null
  let genrePicks = []
  if (genres.length) {
    genre = { name: genres[0].genre, share: totalMin ? Math.round(100 * Number(genres[0].minutes) / totalMin) : 0 }
    const shown = new Set(seriesPicks.map(x => x.id))
    genrePicks = notOwned.filter(p => p.popular_rank && (p.genres || []).includes(genre.name) && !shown.has(`steam:${p.appid}`))
      .sort((a, b) => Number(a.popular_rank) - Number(b.popular_rank)).slice(0, PER_TAB)
      .map(p => ({
        id: `steam:${p.appid}`, gameName: p.name, platform: 'steam', href: gameHref('steam', p.appid), art: steamArt(p.appid),
        tag: Number(p.discount_pct) ? `${p.discount_pct}% off` : `#${p.popular_rank} on Steam`,
        reason: `Popular ${genre.name} game — ${genre.name} is ${genre.share}% of your playtime`,
        price: priceTag(p),
      }))
  }

  // Each franchise's circle shows a game from the series: a PlayStation icon if there is one (square, crops round
  // nicely), else the Steam cover of the game you've earned most in. Initials stay underneath as a fallback.
  const coverFor = s => {
    const ps = s.games.filter(g => g.platform === 'playstation' && g.icon_url).sort((a, b) => b.earned - a.earned)[0]
    if (ps) return [ps.icon_url]
    const st = s.games.filter(g => g.platform === 'steam').sort((a, b) => b.earned - a.earned)[0]
    return st ? [steamArt(st.external_id).capsule, steamArt(st.external_id).header] : []
  }
  const franchises = series.slice(0, 4).map((s, i) => ({
    id: s.key, art: coverFor(s), name: s.name, earned: s.done === s.games.length, href: `/me/games?series=${encodeURIComponent(s.key)}`,
    initials: s.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(),
    tone: s.done === s.games.length ? 'gold' : 'accent',
    detail: `${s.done} of ${s.games.length} finished · ${s.cred.toLocaleString()} cred`,
  }))

  return {
    groups: [
      { id: 'almost', title: 'Almost there', subtitle: 'Closest to 100% in your library', items: almost },
      { id: 'series', title: 'Finish the series', subtitle: 'From series you already play', items: seriesPicks },
      { id: 'genre', title: genre ? `Because you play ${genre.name}` : 'Because you play…', subtitle: genre ? `${genre.share}% of your playtime` : 'Sync Steam to learn your favourite genres', items: genrePicks },
    ],
    franchises,
    topGenre: genre,
  }
}
