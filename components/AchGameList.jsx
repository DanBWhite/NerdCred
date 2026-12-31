'use client'
import TopTrophy from './TopTrophy'
import { hasTopTrophy } from '@/lib/topTrophy'

import { useState } from 'react'
import GameArt from './GameArt'
import HardcoreMark from './HardcoreMark'
import { Cup, TROPHY_COLORS } from './GameRow'
import { Guide } from './GameAchievements'
import GameGuide from './GameGuide'
import { pctText } from '@/lib/format'

const pct = p => (p == null ? 'rarity unknown' : `${pctText(p)}% of players`)

function Ach({ a }) {
  const [guide, setGuide] = useState(false)
  return (
    <li className={`agl-ach${a.unlocked ? ' got' : ''}${!a.unlocked && a.id ? ' tappable' : ''}`}
      onClick={!a.unlocked && a.id ? e => { if (!e.target.closest('.agl-guide')) setGuide(g => !g) } : undefined}>
      {a.icon ? <GameArt sources={[a.icon]} alt="" className="agl-icon" /> : <div className="agl-icon art-fallback" />}
      <div className="agl-main">
        <b>{a.name}{a.hardcore && <HardcoreMark />}{a.dlc && <span className="dlc-tag">DLC</span>}</b>
        {a.description && <span>{a.description}</span>}
        {a.softcoreAt && <span className="sc-note">Unlocked in softcore · earn it in hardcore to count</span>}
      </div>
      <div className="agl-side">
        <span className="agl-cred">+{a.cred}</span>
        <span className={a.percent != null && a.percent < 5 ? 'rare' : ''}>{pct(a.percent)}</span>
        {!a.unlocked && a.id && (
          <button type="button" data-track="guide" className="guide-btn" aria-expanded={guide}
            onClick={e => { e.stopPropagation(); setGuide(g => !g) }}>{guide ? 'Hide guide' : '▶ Guide'}</button>
        )}
      </div>
      {guide && <div className="agl-guide"><Guide id={a.id} /></div>}
    </li>
  )
}

// Achievements page, by game: tap a game to open its achievements right here (still to get first, easiest on top)
// source: where to load a game's achievements from (yours by default; a member's public profile passes theirs)
export default function AchGameList({ games, source = '/api/me/game-achievements' }) {
  const [open, setOpen] = useState(null)
  const [data, setData] = useState({})
  async function toggle(id) {
    setOpen(open === id ? null : id)
    if (data[id] && data[id] !== 'error') return
    setData(d => ({ ...d, [id]: 'loading' }))
    try {
      const r = await fetch(`${source}?game=${id}`)
      setData(d => ({ ...d, [id]: r.ok ? null : 'error' }))
      if (r.ok) { const j = await r.json(); setData(d => ({ ...d, [id]: j })) }
    } catch { setData(d => ({ ...d, [id]: 'error' })) }
  }
  return (
    <ul className="agl">
      {games.map(g => {
        const p = g.total > 0 ? Math.round(g.progress * 100) : null
        const d = data[g.id]
        return (
          <li key={g.id} className={`agl-game${open === g.id ? ' open' : ''}`}>
            <button type="button" className={`game-row${g.complete ? ' complete' : ''}${g.platinum ? ' plat' : ''}`} onClick={() => toggle(g.id)} aria-expanded={open === g.id}>
              <div className="gr-art">{g.art ? <GameArt sources={[g.art.capsule, g.art.header]} alt="" className="gr-img" /> : <div className="art-fallback gr-img" />}</div>
              <div className="gr-body">
                <div className="gr-name">{g.name}</div>
                <div className="gr-mid">
                  {g.trophies ? (
                    <span className="gr-trophies">
                      {Object.entries(g.trophies).map(([t, n]) => <span key={t} className={n ? '' : 'none'} title={t}><Cup color={TROPHY_COLORS[t]} /><b>{n}</b></span>)}
                    </span>
                  ) : g.complete && hasTopTrophy(g.platform)
                    ? <TopTrophy platform={g.platform} size={18} label />
                    : <span className="gr-meta">{g.softcore != null ? `Hardcore ${g.unlocked} / ${g.total} · Softcore ${g.softcore} / ${g.total}` : `${g.unlocked} / ${g.total} achievements`}</span>}
                  {p != null && <div className="gr-pct">{p}%</div>}
                </div>
                {p != null && <div className="gr-bar"><i style={{ width: `${p}%` }} /></div>}
                <div className="gr-meta">{g.total - g.unlocked > 0 ? `${g.total - g.unlocked} left` : 'All done'}{g.cred > 0 ? ` · ${g.cred.toLocaleString()} cred` : ''} <span className="agl-chev">{open === g.id ? '▴' : '▾'}</span></div>
              </div>
            </button>
            {open === g.id && (
              <div className="agl-panel">
                <a className="agl-open agl-open-top" href={g.href}>Go to game page →</a>
                {d === 'loading' || !d ? <p className="muted">Loading…</p> : d === 'error' ? <p className="form-error">Couldn’t load those. Try again.</p> : (
                  <>
                    {d.left.length > 0 && <><h4>Still to get · {d.left.length} · easiest first</h4><ul>{d.left.map(a => <Ach key={a.id} a={a} />)}</ul></>}
                    {/* Both lists, always: what's left, then everything you've unlocked */}
                    {d.unlocked.length > 0 && <><h4>Unlocked · {d.unlocked.length} · newest first</h4><ul>{d.unlocked.map(a => <Ach key={a.id} a={a} />)}</ul></>}
                    <GameGuide name={g.name} />
                    <a className="agl-open" href={g.href}>Go to game page →</a>
                  </>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
