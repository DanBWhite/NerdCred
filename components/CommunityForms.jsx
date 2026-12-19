'use client'

import { useState } from 'react'

async function send(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong'), { reason: j.reason })
  return j
}

export const RULES = [
  'Be kind. No harassment, hate, slurs or personal attacks.',
  'Spoilers go behind a warning: start with “Spoiler:”.',
  'No spam, scams, cheats for sale or self-promotion.',
  'You must be 13 or older to post.',
  'Three reports hide a post until we review it.',
]

// Shown instead of the post box when someone can't post yet.
export function PostGate({ reason }) {
  const [over13, setOver13] = useState(false)
  const [rules, setRules] = useState(false)
  const [err, setErr] = useState(null)
  if (reason === 'signin') return <div className="gate card"><p>Sign in to join the conversation.</p><a className="btn-primary" href="/api/auth/login">Sign in</a></div>
  if (reason === 'link') return <div className="gate card"><p>Link Steam or PlayStation to post. A real gaming account behind every post keeps spam out.</p><a className="btn-primary" href="/me/platforms">Link a platform</a></div>
  return (
    <div className="gate card">
      <h4>Community rules</h4>
      <ul className="rules">{RULES.map(r => <li key={r}>{r}</li>)}</ul>
      <label><input type="checkbox" checked={over13} onChange={e => setOver13(e.target.checked)} /> I’m 13 or older</label>
      <label><input type="checkbox" checked={rules} onChange={e => setRules(e.target.checked)} /> I’ll follow the community rules</label>
      <button className="btn-primary" disabled={!over13 || !rules} onClick={async () => {
        try { await send('/api/community/rules', { over13, rules }); location.reload() } catch (e) { setErr(e.message) }
      }}>Join the community</button>
      {err && <p className="form-err">{err}</p>}
    </div>
  )
}

export function NewThreadForm({ gameId = null, placeholder = 'What’s on your mind?' }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  if (!open) return <button className="btn-primary" data-track="new thread" onClick={() => setOpen(true)}>+ New thread</button>
  return (
    <form className="post-form card" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setErr(null)
      try { const { id } = await send('/api/community/threads', { gameId, title, body }); location.href = `/community/t/${id}` }
      catch (e) { setErr(e.message); setBusy(false) }
    }}>
      <input className="search" value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" maxLength={120} required />
      <textarea value={body} onChange={e => setBody(e.target.value)} placeholder={placeholder} rows={5} maxLength={5000} required />
      <div className="form-row">
        <button type="button" className="chip" onClick={() => setOpen(false)}>Cancel</button>
        <button className="btn-primary" disabled={busy}>{busy ? 'Posting…' : 'Post thread'}</button>
      </div>
      {err && <p className="form-err">{err}</p>}
    </form>
  )
}

export function ReplyForm({ threadId }) {
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  return (
    <form className="post-form card" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setErr(null)
      try { await send(`/api/community/threads/${threadId}/posts`, { body }); location.reload() }
      catch (e) { setErr(e.message); setBusy(false) }
    }}>
      <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Write a reply…" rows={4} maxLength={5000} required />
      <div className="form-row"><button className="btn-primary" disabled={busy || !body.trim()}>{busy ? 'Posting…' : 'Reply'}</button></div>
      {err && <p className="form-err">{err}</p>}
    </form>
  )
}

export function ReportButton({ postId }) {
  const [state, setState] = useState('idle')        // idle -> confirm -> busy -> done
  if (state === 'done') return <span className="report done">Reported. Thanks.</span>
  return (
    <button className={`report${state === 'confirm' ? ' armed' : ''}`} disabled={state === 'busy'} onClick={async () => {
      if (state === 'idle') { setState('confirm'); setTimeout(() => setState(s => (s === 'confirm' ? 'idle' : s)), 4000); return }
      setState('busy')
      try { await send('/api/community/report', { postId }); setState('done') } catch { setState('idle') }
    }}>{state === 'confirm' ? 'Tap again to report' : 'Report'}</button>
  )
}

export function ModButtons({ postId }) {
  const [msg, setMsg] = useState(null)
  const go = async action => { try { await send('/api/community/moderate', { postId, action }); setMsg(action === 'delete' ? 'Deleted' : 'Restored') } catch (e) { setMsg(e.message) } }
  if (msg) return <span className="muted small">{msg}</span>
  return <span className="mod"><button className="chip" onClick={() => go('restore')}>Restore</button><button className="chip danger" onClick={() => go('delete')}>Delete</button></span>
}
