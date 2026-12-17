'use client'

import { useEffect, useState } from 'react'
import { LEADERBOARD_SCOPES } from '@/lib/data'

export default function Leaderboard({ initialScope = 'friends', initialRows = [] }) {
  const [scope, setScope] = useState(initialScope)
  const [rows, setRows] = useState(initialRows)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (scope === initialScope) { setRows(initialRows); setError(false); return }
    let cancelled = false
    setError(false)
    fetch(`/api/leaderboard?scope=${scope}`)
      .then(r => { if (!r.ok) throw new Error(r.statusText); return r.json() })
      .then(json => { if (!cancelled) setRows(json) })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [scope, initialScope, initialRows])

  return (
    <section className="card lb">
      <h3>Leaderboard <span>This month</span></h3>
      <div className="tabs" role="tablist">
        {LEADERBOARD_SCOPES.map(s => (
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
      {rows.map(r => (
        <div className={`lrow${r.isMe ? ' me' : ''}${r.rank <= 3 ? ` r${r.rank}` : ''}`} key={`${scope}-${r.username}`}>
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
