import { topicCached } from './topicCache'

// Movies (beta): with a TMDB key (later), trending / top rated / "more like this" with posters from TMDB.
// Without one (now): Wikidata — free, no key, CC0 data — big recent films, all-time classics and "more like this"
// by shared genres, ranked by how many Wikipedias cover the film. Every movie links to its IMDb page.
// Answers are shared by topic (topic_cache) so Wikidata is asked rarely.
// TMDB terms ask for credit: "This product uses the TMDB API but is not endorsed or certified by TMDB."
const TMDB = 'https://api.themoviedb.org/3'
const IMG = 'https://image.tmdb.org/t/p/w342'
export const tmdbConfigured = () => Boolean(process.env.TMDB_API_KEY)

async function tmdb(path, params = {}) {
  const key = process.env.TMDB_API_KEY
  const q = new URLSearchParams(params)
  const bearer = key.length > 40   // v4 read token vs v3 key
  if (!bearer) q.set('api_key', key)
  const res = await fetch(`${TMDB}${path}?${q}`, { headers: bearer ? { Authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`TMDB ${path} ${res.status}`)
  return res.json()
}

const movie = m => ({
  id: m.id, title: m.title, year: (m.release_date || '').slice(0, 4), rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
  poster: m.poster_path ? `${IMG}${m.poster_path}` : null, overview: m.overview || '',
  href: `/movies?like=${m.id}`,
})

const SIX = 6 * 3600_000
export async function movieRows(likeId) {
  if (!tmdbConfigured()) return wikidataRows(likeId)
  const get = (key, path, params) => topicCached(`tmdb:${key}`, SIX, async () => (await tmdb(path, params)).results?.map(movie) || []).catch(() => [])
  const rows = []
  if (likeId && /^\d+$/.test(String(likeId))) {
    const base = await topicCached(`tmdb:movie:${likeId}`, SIX, () => tmdb(`/movie/${likeId}`, { append_to_response: 'external_ids' })).catch(() => null)
    const recs = await get(`recs:${likeId}`, `/movie/${likeId}/recommendations`)
    if (base) rows.push({ id: 'like', title: `Because you picked ${base.title}`, subtitle: 'Recommended from TMDB', items: recs,
      pick: { ...movie(base), imdb: base.external_ids?.imdb_id || base.imdb_id || null } })
  }
  const [trending, top, now] = await Promise.all([
    get('trending', '/trending/movie/week'), get('top', '/movie/top_rated'), get('now', '/movie/now_playing'),
  ])
  rows.push({ id: 'trending', title: 'Trending this week', items: trending })
  rows.push({ id: 'now', title: 'In cinemas now', items: now })
  rows.push({ id: 'top', title: 'All-time top rated', items: top })
  return rows.filter(r => r.items?.length || r.pick)
}

export async function imdbIdFor(tmdbId) {
  if (!tmdbConfigured()) return null
  const ext = await topicCached(`tmdb:ext:${tmdbId}`, 30 * 86400_000, () => tmdb(`/movie/${tmdbId}/external_ids`)).catch(() => null)
  return ext?.imdb_id || null
}

// ---- Wikidata (no key) ----
const WD = 'https://query.wikidata.org/sparql'
async function sparql(q) {
  const res = await fetch(`${WD}?format=json&query=${encodeURIComponent(q)}`, {
    headers: { accept: 'application/sparql-results+json', 'user-agent': 'NerdCred/1.0 (https://nerdcred.app; hello@nerdcred.app)' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`Wikidata ${res.status}`)
  return (await res.json()).results.bindings
}
const v = (b, k) => b[k]?.value
function films(bindings, skip) {
  const seen = new Set(), out = []
  for (const b of bindings) {
    const qid = v(b, 'film')?.split('/').pop()
    if (!qid || qid === skip || seen.has(qid)) continue
    seen.add(qid)
    const title = v(b, 'filmLabel')
    if (!title || /^Q\d+$/.test(title)) continue
    out.push({ id: qid, title, year: (v(b, 'date') || '').slice(0, 4), rating: null, poster: null,
      imdb: v(b, 'imdb') || null, href: `/movies?like=${qid}` })
  }
  return out
}
const FILM = `?film wdt:P31 wd:Q11424; wdt:P345 ?imdb; wikibase:sitelinks ?links.`
const LABEL = `SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }`
const DAY = 86400_000

async function wikidataRows(likeId) {
  const get = (key, q, skip) => topicCached(`wikidata:${key}`, DAY, async () => films(await sparql(q), skip)).catch(() => [])
  const year = new Date().getFullYear()
  const rows = []
  if (likeId && /^Q\d+$/.test(String(likeId))) {
    const [base] = await get(`film2:${likeId}`, `SELECT ?film ?filmLabel ?imdb (MIN(?d) AS ?date) WHERE { VALUES ?film { wd:${likeId} } OPTIONAL { ?film wdt:P345 ?imdb } OPTIONAL { ?film wdt:P577 ?d } ${LABEL} } GROUP BY ?film ?filmLabel ?imdb LIMIT 1`)
    const like = await get(`like2:${likeId}`, `SELECT ?film ?filmLabel ?imdb (MIN(?d) AS ?date) (SAMPLE(?l) AS ?links) (COUNT(DISTINCT ?g) AS ?shared) WHERE {
        wd:${likeId} wdt:P136 ?g. ${FILM.replace('?links', '?l')} ?film wdt:P136 ?g. OPTIONAL { ?film wdt:P577 ?d } ${LABEL}
      } GROUP BY ?film ?filmLabel ?imdb ORDER BY DESC(?shared) DESC(?links) LIMIT 40`, likeId)
    if (base) rows.push({ id: 'like', title: `More like ${base.title}`, subtitle: 'shares its genres', items: like.slice(0, 24), pick: base })
  }
  const [recent, classics] = await Promise.all([
    get(`recent2:${year}`, `SELECT ?film ?filmLabel ?imdb ?date ?links WHERE { ${FILM} ?film wdt:P577 ?date.
        FILTER(?date >= "${year - 1}-01-01T00:00:00Z"^^xsd:dateTime && ?date <= NOW())
        FILTER NOT EXISTS { ?film wdt:P577 ?older. FILTER(?older < "${year - 1}-01-01T00:00:00Z"^^xsd:dateTime) }
        ${LABEL} } ORDER BY DESC(?links) LIMIT 60`),
    get('classics2', `SELECT ?film ?filmLabel ?imdb (MIN(?d) AS ?date) (SAMPLE(?l) AS ?links) WHERE { ${FILM.replace('?links', '?l')} FILTER(?l > 90) OPTIONAL { ?film wdt:P577 ?d } ${LABEL} }
        GROUP BY ?film ?filmLabel ?imdb ORDER BY DESC(?links) LIMIT 60`),
  ])
  rows.push({ id: 'recent', title: 'Big recent films', subtitle: `${year - 1}–${year}`, items: recent.slice(0, 24) })
  rows.push({ id: 'classics', title: 'All-time classics', subtitle: 'the most talked-about films ever', items: classics.slice(0, 24) })
  return rows.filter(r => r.items?.length || r.pick)
}
