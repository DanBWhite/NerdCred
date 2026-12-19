'use client'

import { useState } from 'react'
import GameArt from './GameArt'

const pct = p => p == null ? '' : `${p < 1 ? p.toFixed(2) : p.toFixed(1)}% of players`
const day = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''

function AchList({ list }) {
  return (
      <ul className="gp-ach-list">
        {list.map((a, i) => (
          <li key={`${a.name}-${i}`} className={a.unlocked ? '' : 'locked'}>
            {a.icon ? <GameArt sources={[a.icon]} alt="" className="ach-icon" /> : <div className="ach-icon art-fallback" />}
            <div className="ga-main">
              <b>{a.name}</b>
              {a.description && <span>{a.description}</span>}
            </div>
            <div className="ga-side">
              <b>+{a.cred}</b>
              <em>{pct(a.percent)}</em>
              {a.unlocked && <i>{day(a.unlockedAt)}</i>}
            </div>
          </li>
        ))}
      </ul>
  )
}

// Your achievements for one game: Unlocked / Still to get (easiest first) / All
export default function GameAchievements({ items, owned = true, totalCred = 0 }) {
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
            <span className="ach-none">{owned ? 'Nothing unlocked yet' : 'No achievements earned'}</span>
            <em>{items.length} up for grabs · up to {totalCred.toLocaleString()} cred</em>
            <i className="chev" aria-hidden="true">⌄</i>
          </span>
        </summary>
        <p className="muted small ach-hint">Easiest first: these are the ones most players get.</p>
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
