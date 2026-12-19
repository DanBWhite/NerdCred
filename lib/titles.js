import { query } from './db'
import { levelFor, LEVEL_TITLES } from './dashboard'
import { seriesKey } from './recommend'
import { toArray } from './store'

// Titles members earn automatically. Each comes with a costume for the pixel nerd.
//   Level   every level title up to yours (Newbie … Mythic Nerd)
//   Genre   100+ unlocked achievements in games of a Steam genre → "<Genre> Nerd" (needs genre data from Steam)
//   Series  every game you own in a series (2+) finished to 100% → "<Series> Completionist"
//   Game    a game finished to 100% → "<Game> Master"
//   Rarity  achievements fewer than 1% of players have: 1+ → Rare Hunter, 10+ → Ultra-Rare Hunter
export const GENRE_COSTUMES = {
  RPG: ['wizard', 'Nerd Wizard', '#8e5cf0'], Action: ['knight', 'Nerd Knight', '#9aa3b5'], Adventure: ['explorer', 'Nerd Explorer', '#c9a23a'],
  Strategy: ['general', 'Nerd General', '#6b7d56'], Simulation: ['space', 'Space Nerd', '#1fae8b'], Racing: ['racer', 'Racing Nerd', '#e84545'],
  Sports: ['sports', 'Sports Nerd', '#2bb673'], Indie: ['nerd', 'Indie Nerd', '#ff8a3d'], Casual: ['nerd', 'Casual Nerd', '#3d8bff'],
  'Massively Multiplayer': ['knight', 'Raid Nerd', '#b5874f'],
}
const GENRE_MIN = 100
const LEVEL_TINT = '#2f80d1'
const titleCase = s => s.replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())

export async function titlesFor(userId) {
  const [credR, games, genres, rare] = await Promise.all([
    query('SELECT cred FROM user_cred WHERE user_id = $1', [userId]),
    query(`SELECT p.game_id, p.name, p.total, p.unlocked, g.platform, g.external_id, s.genres
           FROM user_game_progress p JOIN games g ON g.id = p.game_id
           LEFT JOIN steam_store s ON g.platform = 'steam' AND s.appid = g.external_id
           WHERE p.user_id = $1`, [userId]),
    query(`SELECT genre, count(*) AS n FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
           JOIN games g ON g.id = a.game_id AND g.platform = 'steam' JOIN steam_store s ON s.appid = g.external_id,
           unnest(s.genres) AS genre WHERE ua.user_id = $1 GROUP BY genre`, [userId]),
    query(`SELECT count(*) AS n FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
           WHERE ua.user_id = $1 AND a.global_percent < 1`, [userId]),
  ])
  const cred = Number(credR.rows[0]?.cred || 0)
  const lvl = levelFor(cred)
  const earned = []
  const next = []

  // Level titles
  for (const [min, label] of [...LEVEL_TITLES].reverse()) {
    if (lvl.level >= min) earned.push({ key: `level:${label}`, label, kind: 'Level', costume: label === 'Mythic Nerd' || label === 'Grand Nerd' ? 'crown' : 'nerd', tint: LEVEL_TINT, how: `Reached level ${min}` })
    else { next.push({ key: `level:${label}`, label, kind: 'Level', costume: 'nerd', tint: LEVEL_TINT, how: `Reach level ${min}`, progress: cred, goal: 40 * (min - 1) ** 2 }); break }
  }
  // Genre titles
  const genreCounts = new Map(genres.rows.map(r => [r.genre, Number(r.n)]))
  for (const [genre, [costume, label, tint]] of Object.entries(GENRE_COSTUMES)) {
    const n = genreCounts.get(genre) || 0
    const t = { key: `genre:${genre}`, label, kind: 'Genre', costume, tint, how: `${GENRE_MIN}+ achievements in ${genre} games` }
    if (n >= GENRE_MIN) earned.push({ ...t, how: `${n.toLocaleString()} achievements in ${genre} games` })
    else if (n >= 10) next.push({ ...t, progress: n, goal: GENRE_MIN })
  }
  // Game + series titles
  const list = games.rows.map(r => ({ ...r, total: Number(r.total), unlocked: Number(r.unlocked), genres: toArray(r.genres) }))
  const costumeFor = g => GENRE_COSTUMES[g.genres.find(x => GENRE_COSTUMES[x])]?.slice(0, 1)[0] || 'crown'
  const tintFor = g => GENRE_COSTUMES[g.genres.find(x => GENRE_COSTUMES[x])]?.[2] || '#ffcf3f'
  for (const g of list) {
    if (g.total > 0 && g.unlocked === g.total) earned.push({ key: `game:${g.game_id}`, label: `${g.name} Master`, kind: 'Game', costume: costumeFor(g), tint: tintFor(g), how: `Every achievement in ${g.name}` })
  }
  const series = new Map()
  for (const g of list) { const k = seriesKey(g.name); if (k.length >= 4) series.set(k, [...(series.get(k) || []), g]) }
  for (const [k, gs] of series) {
    if (gs.length < 2) continue
    const done = gs.filter(g => g.total > 0 && g.unlocked === g.total).length
    const t = { key: `series:${k}`, label: `${titleCase(k)} Completionist`, kind: 'Series', costume: 'crown', tint: '#ffcf3f', how: `100% in all ${gs.length} ${titleCase(k)} games you own` }
    if (done === gs.length) earned.push(t)
    else if (done > 0) next.push({ ...t, progress: done, goal: gs.length })
  }
  // Rarity
  const rareN = Number(rare.rows[0].n)
  const rareT = [[1, 'Rare Hunter', 'an achievement fewer than 1% of players have'], [10, 'Ultra-Rare Hunter', '10 achievements fewer than 1% of players have']]
  for (const [min, label, how] of rareT) {
    const t = { key: `rare:${min}`, label, kind: 'Rarity', costume: 'detective', tint: '#b5874f', how: `Unlocked ${how}` }
    if (rareN >= min) earned.push(t)
    else { next.push({ ...t, how: `Unlock ${how}`, progress: rareN, goal: min }); break }
  }
  next.sort((a, b) => b.progress / b.goal - a.progress / a.goal)
  return { earned, next: next.slice(0, 6), level: lvl }
}

// Unlocked achievements with icons, rarest first, for the avatar picker
export async function iconChoices(userId, limit = 60) {
  const { rows } = await query(
    `SELECT a.id, a.name, a.icon_url, a.global_percent, g.name AS game
     FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
     WHERE ua.user_id = $1 AND a.icon_url IS NOT NULL
     ORDER BY a.global_percent ASC NULLS LAST, ua.unlocked_at DESC LIMIT $2`, [userId, limit])
  return rows.map(r => ({ id: r.id, name: r.name, icon: r.icon_url, game: r.game, percent: r.global_percent == null ? null : Number(r.global_percent) }))
}

// Save title/avatar choices; everything is checked against what the member has actually earned.
export async function saveProfile(userId, { title, avatar }) {
  const { earned } = await titlesFor(userId)
  if (title !== undefined) {
    if (title === null) await query('UPDATE users SET title_key = NULL, title_label = NULL WHERE id = $1', [userId])
    else {
      const t = earned.find(e => e.key === title)
      if (!t) return { error: 'You haven’t earned that title yet.' }
      await query('UPDATE users SET title_key = $2, title_label = $3 WHERE id = $1', [userId, t.key, t.label])
    }
  }
  if (avatar !== undefined) {
    if (avatar?.type === 'nerd') {
      const allowed = new Map([['nerd', LEVEL_TINT], ...earned.map(e => [e.costume, e.tint])])
      if (!allowed.has(avatar.costume)) return { error: 'That outfit comes with a title you haven’t earned yet.' }
      await query('UPDATE users SET avatar_costume = $2, avatar_tint = $3, avatar_icon = NULL WHERE id = $1', [userId, avatar.costume, allowed.get(avatar.costume)])
    } else if (avatar?.type === 'icon') {
      const { rows } = await query(
        `SELECT a.icon_url FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
         WHERE ua.user_id = $1 AND a.id = $2 AND a.icon_url IS NOT NULL`, [userId, String(avatar.achievementId || '')])
      if (!rows[0]) return { error: 'Pick an achievement you’ve unlocked.' }
      await query('UPDATE users SET avatar_icon = $2, avatar_costume = NULL WHERE id = $1', [userId, rows[0].icon_url])
    } else if (avatar === null) {
      await query('UPDATE users SET avatar_icon = NULL, avatar_costume = NULL, avatar_tint = NULL WHERE id = $1', [userId])
    } else return { error: 'Unknown avatar.' }
  }
  return { ok: true }
}
