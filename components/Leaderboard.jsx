'use client'

import { useEffect, useState } from 'react'

export default function Leaderboard({ scopes, initialScope, initialRows = [] }) {
  const [scope, setScope] = useState(initialScope)
  const [rows, setRows] = useState(initialRows)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (scope === initialScope) { setRows(initialRows); setError(false); return }
    let cancelled = false
    setError(false)
    fetch(`/api/leaderboard?scope=${scope}`, { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error(r.statusText); return r.json() })
      .then(json => { if (!cancelled) setRows(json) })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [scope, initialScope, initialRows])

  return (
    <section className="card lb">
      <h3>Leaderboard <span>All time</span></h3>
      <div className="tabs" role="tablist">
        {scopes.map(s => (
          <button
            key={s.id}
            role="tab"
            aria-selected={scope === s.id}
            className={scope === s.id ? 'tab on' : 'tab'}
            onClick={() => setScope(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
      {error && <p className="muted">Couldn't load this leaderboard.</p>}
      {!error && rows.length === 0 && <p className="empty">Nobody's on the board yet. Sync Steam to claim #1.</p>}
      {rows.map(r => (
        <div className={`lrow${r.isMe ? ' me' : ''}${r.rank <= 3 ? ` r${r.rank}` : ''}`} key={`${scope}-${r.rank}-${r.username}`}>
          <span className="rank">{r.rank}</span>
          <i className="pic" style={{ background: `linear-gradient(135deg, ${r.avatar[0]}, ${r.avatar[1]})` }} />
          <div className="who">
            <div className="nm">{r.username}</div>
            <div className="lv">Lvl {r.level} · {r.title}</div>
          </div>
          <span className="pts2">{r.cred.toLocaleString()}</span>
        </div>
      ))}
    </section>
  )
}
