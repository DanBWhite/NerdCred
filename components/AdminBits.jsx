'use client'

import { useState } from 'react'

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Failed')
  return j
}

export function SeenButton({ area, count }) {
  const [done, setDone] = useState(false)
  if (!count || done) return null
  return <button className="chip" onClick={async () => { await post('/api/admin/seen', { area }).catch(() => {}); setDone(true) }}>Mark {count} seen</button>
}

export function MemberActions({ m }) {
  const [role, setRole] = useState(m.role)
  const [banned, setBanned] = useState(Boolean(m.banned_at))
  const [msg, setMsg] = useState(null)
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const run = async (body, after) => { setMsg(null); try { await post('/api/admin/members', { userId: m.id, ...body }); after(); setMsg('Saved') } catch (e) { setMsg(e.message) } }
  return (
    <div className="mem-actions">
      <select value={role} disabled={banned} onChange={e => { const r = e.target.value; run({ action: 'role', role: r }, () => setRole(r)) }}>
        <option value="member">Member</option><option value="moderator">Moderator</option><option value="admin">Admin</option>
      </select>
      {banned
        ? <button className="chip" onClick={() => run({ action: 'unban' }, () => setBanned(false))}>Unban</button>
        : asking
          ? <span className="ban-ask"><input className="search" placeholder="Reason (optional)" value={reason} onChange={e => setReason(e.target.value)} /><button className="chip danger" onClick={() => run({ action: 'ban', reason }, () => { setBanned(true); setRole('member'); setAsking(false) })}>Confirm ban</button><button className="chip" onClick={() => setAsking(false)}>Cancel</button></span>
          : <button className="chip danger" onClick={() => setAsking(true)}>Ban</button>}
      {msg && <span className="muted small">{msg}</span>}
    </div>
  )
}
