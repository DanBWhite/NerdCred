// IGDB (Twitch's game database): game info for every platform. Credentials come from Parameter Store
// (/nerdcred/igdb-client-id, /nerdcred/igdb-client-secret) via the deploy script. Not used for achievements or prices.
const TOKEN_URL = 'https://id.twitch.tv/oauth2/token'
const API = 'https://api.igdb.com/v4'
let token = null   // { value, expires }

export const igdbConfigured = () => Boolean(process.env.IGDB_CLIENT_ID && process.env.IGDB_CLIENT_SECRET)

async function accessToken() {
  if (token && Date.now() < token.expires - 60_000) return token.value
  const u = new URL(TOKEN_URL)
  u.searchParams.set('client_id', process.env.IGDB_CLIENT_ID)
  u.searchParams.set('client_secret', process.env.IGDB_CLIENT_SECRET)
  u.searchParams.set('grant_type', 'client_credentials')
  const res = await fetch(u, { method: 'POST', signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(`IGDB sign-in failed (${res.status})`)
  const j = await res.json()
  token = { value: j.access_token, expires: Date.now() + Number(j.expires_in || 3600) * 1000 }
  return token.value
}

// POST an Apicalypse query, e.g. igdb('games', 'search "halo"; fields name; limit 5;')
export async function igdb(endpoint, body, { retry = true } = {}) {
  if (!igdbConfigured()) throw new Error('IGDB is not configured')
  const res = await fetch(`${API}/${endpoint}`, {
    method: 'POST', body, signal: AbortSignal.timeout(6000),
    headers: { 'Client-ID': process.env.IGDB_CLIENT_ID, Authorization: `Bearer ${await accessToken()}`, Accept: 'application/json' },
  })
  if (res.status === 401 && retry) { token = null; return igdb(endpoint, body, { retry: false }) }
  if (res.status === 429 && retry) { await new Promise(r => setTimeout(r, 1000)); return igdb(endpoint, body, { retry: false }) }
  if (!res.ok) throw new Error(`IGDB ${endpoint} ${res.status}`)
  return res.json()
}

export const coverUrl = (imageId, size = 't_cover_big') => (imageId ? `https://images.igdb.com/igdb/image/upload/${size}/${imageId}.jpg` : null)
const STEAM_SOURCE = 1   // external_games: Steam (old "category" and new "external_game_source" both use 1)

// Short platform names for display, newest consoles first
const PLATFORM_ORDER = ['PS5', 'Series X|S', 'XSX', 'Switch 2', 'NS2', 'Switch', 'PS4', 'XONE', 'PC', 'Mac', 'Linux', 'PS3', 'X360', 'Wii U', '3DS', 'Vita']
export function platformList(platforms = []) {
  const names = [...new Set(platforms.map(p => p.abbreviation || p.name).filter(Boolean))]
  return names.sort((a, b) => ((PLATFORM_ORDER.indexOf(a) + 1) || 99) - ((PLATFORM_ORDER.indexOf(b) + 1) || 99))
}
export function steamIdOf(g) {
  const ext = (g.external_games || []).find(e => Number(e.external_game_source ?? e.category) === STEAM_SOURCE && /^\d+$/.test(String(e.uid || '')))
  return ext ? String(ext.uid) : null
}

const GAME_FIELDS = 'name, slug, cover.image_id, first_release_date, platforms.name, platforms.abbreviation, external_games.uid, external_games.category, external_games.external_game_source, version_parent, parent_game'

// Search every platform. Main games first (no editions/ports of another entry).
export async function igdbSearch(q) {
  const safe = q.replace(/["\\]/g, ' ').slice(0, 60)
  const rows = await igdb('games', `search "${safe}"; fields ${GAME_FIELDS}; where version_parent = null; limit 10;`)
  return rows.map(g => ({
    igdbId: String(g.id), name: g.name, steamId: steamIdOf(g), image: coverUrl(g.cover?.image_id, 't_cover_small'),
    platforms: platformList(g.platforms), year: g.first_release_date ? new Date(g.first_release_date * 1000).getUTCFullYear() : null,
  }))
}

// One game for the /game/igdb/<id> page
export async function igdbGame(id) {
  if (!/^\d+$/.test(String(id))) return null
  const [g] = await igdb('games', `fields ${GAME_FIELDS}, summary, genres.name, themes.name, game_modes.name, involved_companies.developer, involved_companies.publisher, involved_companies.company.name, franchises.name, collections.name, total_rating, total_rating_count, screenshots.image_id; where id = ${Number(id)};`)
  if (!g) return null
  const companies = g.involved_companies || []
  return {
    igdbId: String(g.id), name: g.name, slug: g.slug || null, steamId: steamIdOf(g),
    cover: coverUrl(g.cover?.image_id), hero: coverUrl(g.screenshots?.[0]?.image_id, 't_screenshot_big'),
    summary: g.summary || null, platforms: platformList(g.platforms),
    released: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString().slice(0, 10) : null,
    genres: [...(g.genres || []), ...(g.themes || [])].map(x => x.name).slice(0, 6),
    modes: (g.game_modes || []).map(m => m.name),
    developers: companies.filter(c => c.developer).map(c => c.company?.name).filter(Boolean),
    publishers: companies.filter(c => c.publisher && !c.developer).map(c => c.company?.name).filter(Boolean),
    series: (g.franchises?.[0] || g.collections?.[0])?.name || null,
    rating: g.total_rating_count >= 5 ? Math.round(g.total_rating) : null,
  }
}
