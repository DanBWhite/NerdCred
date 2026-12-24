'use client'
import { useState } from 'react'
import GameArt from './GameArt'
import TopTrophy from './TopTrophy'

// Easy platinums list with its own Platform / Sort / Show drop-downs. Changing one fetches just this list
// (/api/hunt) and updates the address, without reloading the page.
export default function HuntList({ initial, platform: p0, sort: s0, hideDone: h0, signedIn, platforms, sorts }) {
  const [games, setGames] = useState(initial)
  const [f, setF] = useState({ platform: p0, sort: s0, hide: h0 ? 'done' : '' })
  const [loading, setLoading] = useState(false)
  async function change(key, value) {
    const next = { ...f, [key]: value }
    setF(next); setLoading(true)
    const qs = new URLSearchParams(Object.entries(next).filter(([k, v]) => v && !(k === 'platform' && v === 'all') && !(k === 'sort' && v === 'easiest')))
    try {
      const r = await fetch(`/api/hunt?${qs}`)
      if (r.ok) setGames((await r.json()).games)
      window.history.replaceState(null, '', `/hunt${qs.toString() ? `?${qs}` : ''}#platinums`)
    } finally { setLoading(false) }
  }
  const select = (key, label, options) => (
    <label>{label}
      <select value={f[key]} onChange={e => change(key, e.target.value)} disabled={loading}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  )
  return (
    <>
      <div className="filter-selects">
        {select('platform', 'Platform', platforms)}
        {select('sort', 'Sort', sorts)}
        {signedIn && select('hide', 'Show', [['', 'All games'], ['done', 'Hide ones I finished']])}
      </div>
      {games.length === 0
        ? <p className="empty">No games here yet. The list grows as members sync their libraries.</p>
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
                    <div className="gr-meta">{g.tags.map(t => <span key={t} className="hunt-tag">{t}</span>)}
                      {g.mine ? <span className="hunt-mine">{g.mine.done ? <TopTrophy platform={g.platform} size={16} label /> : `You: ${g.mine.progress}%`}</span> : null}</div>
                  </div>
                  <div className="hunt-pct"><b>{g.pct}%</b><span>{g.platform === 'steam' ? 'finished' : 'got the platinum'}</span></div>
                </a>
              </li>
            ))}
          </ol>
        )}
    </>
  )
}
