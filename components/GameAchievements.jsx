'use client'
import HardcoreMark from './HardcoreMark'

import { useEffect, useState } from 'react'
import GameArt from './GameArt'
import { Chevron } from './Icons'
import { pctText } from '@/lib/format'

const pct = p => p == null ? '' : `${pctText(p)}% of players`
const day = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''

export function Guide({ id }) {
  const [state, setState] = useState({ loading: true })
  useEffect(() => {
    let live = true
    fetch(`/api/guides/${id}`).then(r => r.json()).then(j => live && setState(j)).catch(() => live && setState({ error: true }))
    return () => { live = false }
  }, [id])
  if (state.loading) return <div className="guide"><p className="muted small">Finding a guide…</p></div>
  const v = state.video
  return (
    <div className="guide">
      {v ? (
        <>
          <div className="guide-video">
            <iframe src={`https://www.youtube-nocookie.com/embed/${v.videoId}`} title={v.title || 'Achievement guide'} loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          </div>
          <p className="muted small">{v.title} · {v.channel}</p>
        </>
      ) : (
        <p className="muted small">{state.busy ? 'We’ve hit today’s video lookups — try again tomorrow, or use the links below.' : 'No video guide found yet.'}</p>
      )}
      <div className="guide-links">
        {(state.links || []).map(l => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>)}
      </div>
    </div>
  )
}

function AchList({ list }) {
  const [openId, setOpenId] = useState(null)
  return (
      <ul className="gp-ach-list">
        {list.map((a, i) => (
          <li key={`${a.name}-${i}`} className={`${a.unlocked ? '' : 'locked'}${openId === a.id ? ' open' : ''}`}>
            {a.icon ? <GameArt sources={[a.icon]} alt="" className="ach-icon" /> : <div className="ach-icon art-fallback" />}
            <div className="ga-main">
              <b>{a.name}{a.hardcore && <HardcoreMark />}</b>
              {a.description && <span>{a.description}</span>}
              {a.softcoreAt && <span className="sc-note">Unlocked in softcore {day(a.softcoreAt)} · earn it in hardcore to count</span>}
            </div>
            <div className="ga-side">
              <b>+{a.cred}</b>
              <em>{pct(a.percent)}</em>
              {a.unlocked && <i>{day(a.unlockedAt)}</i>}
              {!a.unlocked && a.id && (
                <button type="button" data-track="guide" className="guide-btn" aria-expanded={openId === a.id}
                  onClick={() => setOpenId(openId === a.id ? null : a.id)}>{openId === a.id ? 'Hide guide' : '▶ Guide'}</button>
              )}
            </div>
            {openId === a.id && <Guide id={a.id} />}
          </li>
        ))}
      </ul>
  )
}

// PlayStation DLC: one collapsed box per add-on pack, below the base game. Hunters mostly skip these,
// and the platinum (and NerdCred's 100%) only needs the base game.
function DlcPack({ name, items }) {
  const got = items.filter(a => a.unlocked)
  const list = [...got, ...items.filter(a => !a.unlocked).sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1))]
  return (
    <details className="card gp-ach collapsible gp-dlc">
      <summary>
        <h3><span className="dlc-tag">DLC</span> {name}</h3>
        <span className="gp-sum">
          <b className="ach-count">{got.length}/{items.length}</b>
          <Chevron />
        </span>
      </summary>
      <AchList list={list} />
    </details>
  )
}

// Base game first; DLC packs (PlayStation) in their own collapsed boxes underneath
export default function GameAchievements({ items, owned = true, totalCred = 0 }) {
  const base = items.filter(a => !a.dlc)
  const packs = [...new Set(items.filter(a => a.dlc).map(a => a.dlc))]
  if (!packs.length) return <BaseAchievements items={items} owned={owned} totalCred={totalCred} />
  return (
    <>
      {base.length > 0 && <BaseAchievements items={base} owned={owned} totalCred={totalCred} />}
      {packs.map(name => <DlcPack key={name} name={name} items={items.filter(a => a.dlc === name)} />)}
    </>
  )
}

// Your achievements for one game: Unlocked / Still to get (easiest first) / All
function BaseAchievements({ items, owned = true, totalCred = 0 }) {
  const unlocked = items.filter(a => a.unlocked)
  const locked = items.filter(a => !a.unlocked).sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1))
  const tabs = [['unlocked', `Unlocked · ${unlocked.length}`, unlocked], ['locked', `Still to get · ${locked.length}`, locked], ['all', `All · ${items.length}`, [...unlocked, ...locked]]]
  const [tab, setTab] = useState(!owned ? 'all' : unlocked.length ? 'unlocked' : 'locked')
  const list = owned ? tabs.find(t => t[0] === tab)[2] : locked

  // Nothing unlocked (not owned, signed out, or just not started): a collapsed box to tap open
  if (unlocked.length === 0) {
    return (
      <details className="card gp-ach collapsible" id="achievements">
        <summary>
          <h3>Achievements</h3>
          <span className="gp-sum">
            <span className="ach-none">Nothing unlocked yet</span>
            <b className="ach-count">0/{items.length}</b>
            <Chevron />
          </span>
        </summary>
        <AchList list={locked} />
      </details>
    )
  }
  return (
    <section className="card gp-ach" id="achievements">
      <div className="gp-sec-head">
        <h3>{owned ? 'Your achievements' : <>Achievements <span>{items.length} · worth up to {totalCred.toLocaleString()} cred · easiest first</span></>}</h3>
        {owned && <div className="nu-tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>}
      </div>
      {list.length === 0 ? (
        <p className="empty">{tab === 'locked' ? 'You’ve got them all. 🏆' : 'None unlocked yet — the “Still to get” tab shows the easiest ones first.'}</p>
      ) : (
        <AchList list={list} />
      )}
    </section>
  )
}
