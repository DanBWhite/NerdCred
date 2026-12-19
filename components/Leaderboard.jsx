'use client'

import UserAvatar from './UserAvatar'

import { useEffect, useState } from 'react'
import InviteButton from './InviteButton'

export default function Leaderboard({ scopes, initialScope, initialRows = [], inviteUrl, members, membersForGlobal }) {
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

  const lonely = scope === 'friends' && rows.length <= 1
  const globalLocked = members != null && membersForGlobal != null && members < membersForGlobal

  return (
    <section className="card lb">
      <h3>Leaderboard <span>{scope === 'friends' ? 'You and your friends' : 'All time'}</span></h3>
      {scopes.length > 1 && (
        <div className="tabs" role="tablist">
          {scopes.map(s => (
            <button key={s.id} role="tab" aria-selected={scope === s.id}
              className={scope === s.id ? 'tab on' : 'tab'} onClick={() => setScope(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      )}
      {error && <p className="muted">Couldn't load this leaderboard.</p>}
      {rows.map(r => (
        <div className={`lrow${r.isMe ? ' me' : ''}${r.rank <= 3 && !lonely ? ` r${r.rank}` : ''}`} key={`${scope}-${r.rank}-${r.username}`}>
          <span className="rank">{r.rank}</span>
          {r.look?.avatar_icon || r.look?.avatar_costume
            ? <UserAvatar user={r.look} size={34} />
            : <i className="pic" style={{ background: `linear-gradient(135deg, ${r.avatar[0]}, ${r.avatar[1]})` }} />}
          <div className="who">
            <div className="nm">{r.username}{r.founding && <span className="founding-star" title="Founding Hunter">★</span>}</div>
            <div className="lv">Lvl {r.level} · {r.title}</div>
          </div>
          <span className="pts2">{r.cred.toLocaleString()}</span>
        </div>
      ))}
      {scope === 'friends' && inviteUrl && (
        <div className="invite">
          {lonely && <p className="empty">It's lonely at the top. Invite friends and see who's the bigger nerd.</p>}
          <InviteButton url={inviteUrl} />
        </div>
      )}
      {globalLocked && (
        <p className="lb-note">
          The global leaderboard opens at {membersForGlobal} members — {Math.max(0, membersForGlobal - members)} to go.
        </p>
      )}
    </section>
  )
}
