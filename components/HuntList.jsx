'use client'
import { useState } from 'react'
import GameArt from './GameArt'
import TopTrophy from './TopTrophy'

// Easy platinums list with its own Platform / Sort / Show drop-downs. Changing one fetches just this list
// (/api/hunt) and updates the address, without reloading the page.
export default function HuntList({ initial, platform: p0, sort: s0, difficulty: d0, hideDone: h0, signedIn, platforms, devices = [], sorts, difficulties }) {
  const [games, setGames] = useState(initial)
  const [f, setF] = useState({ platform: p0, sort: s0, difficulty: d0, hide: h0 ? 'done' : '' })
  const [loading, setLoading] = useState(false)
  async function change(key, value) {
    const next = { ...f, [key]: value }
    setF(next); setLoading(true)
    const qs = new URLSearchParams(Object.entries(next).filter(([k, v]) => v && !(k === 'platform' && v === 'all') && !(k === 'sort' && v === 'easiest') && !(k === 'difficulty' && v === 'easy')))
    try {
      const r = await fetch(`/api/hunt?${qs}`)
      if (r.ok) setGames((await r.json()).games)
      window.history.replaceState(null, '', `/hunt${qs.toString() ? `?${qs}` : ''}#platinums`)
    } finally { setLoading(false) }
  }
  // `extra`: options under a divider (your handhelds on Platform); no divider when there are none
  const select = (key, label, options, extra = []) => (
    <label>{label}
      <select value={f[key]} onChange={e => change(key, e.target.value)} disabled={loading}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        {extra.length > 0 && <option disabled value="">──────────</option>}
        {extra.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  )
  return (
    <>
      <div className="filter-selects">
        {select('platform', 'Platform', platforms, devices)}
        {select('difficulty', 'Difficulty', difficulties)}
        {select('sort', 'Sort', sorts)}
        {signedIn && select('hide', 'Show', [['', 'All games'], ['done', 'Hide ones I finished']])}
      </div>
      {games.length === 0
        ? <p className="empty">No games match. Try another difficulty or platform; the list grows as members sync their libraries.</p>
        : (
          <ol className={`hunt-list${loading ? ' loading' : ''}`}>
            {games.map((g, i) => (
              <li key={g.id}>
                {/* Finished: platinum outline (every platform has its platinum now) and that platform's top-trophy badge */}
                <a className={`game-row${g.mine?.done ? ' complete' : ''}`} href={g.href}>
                  <span className="hunt-rank">{i + 1}</span>
                  <div className="gr-art">{g.art ? <GameArt sources={[g.art.capsule, g.art.header]} alt="" className="gr-img" /> : <div className="art-fallback gr-img" />}</div>
                  <div className="gr-body">
                    <div className="gr-name">{g.name}</div>
                    <div className="gr-meta">{g.difficulty && <span className={`hunt-diff ${g.difficulty.tier}`} title="100% difficulty, 1-10">{g.difficulty.score}</span>}{g.tags.map(t => <span key={t} className="hunt-tag">{t}</span>)}
                      {/* Finished: just the trophy, right by the console tag; otherwise your progress */}
                      {g.mine?.done ? (g.platform === 'xbox' ? <span className="hunt-mine">100%</span> : <TopTrophy platform={g.platform} size={16} />) : g.mine ? <span className="hunt-mine">You: {g.mine.progress}%</span> : null}</div>
                  </div>
                  <div className="hunt-pct"><b>{g.pct}%</b><span>{f.sort === 'popular' && g.owners ? `${g.owners} member${g.owners === 1 ? '' : 's'} own it` : 'earned it'}</span></div>
                </a>
              </li>
            ))}
          </ol>
        )}
    </>
  )
}
