'use client'

import { useState } from 'react'

// Connect RetroAchievements: 1) your username, 2) put a short code in your profile motto and tap Check.
export default function RetroLinkFlow() {
  const [step, setStep] = useState('name')        // name -> code -> done
  const [username, setUsername] = useState('')
  const [info, setInfo] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  async function post(url, body) {
    setBusy(true); setError(null)
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      const json = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(json.error || 'Something went wrong')
      return json
    } catch (e) {
      setError(e.message)
      return null
    } finally {
      setBusy(false)
    }
  }
  async function start(e) {
    e.preventDefault()
    const json = await post('/api/link/retro/start', { username })
    if (json) { setInfo(json); setStep('code') }
  }
  async function verify() {
    const json = await post('/api/link/retro/verify')
    if (json?.verified) setStep('done')
    else if (json?.error) setError(json.error)
  }
  async function copy() {
    try { await navigator.clipboard.writeText(info.code); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {}
  }

  if (step === 'done') {
    return (
      <div className="card psn-step">
        <h2>✓ RetroAchievements linked</h2>
        <p>Your games and achievements are syncing now. Big libraries take a few minutes. You can take the code out of your motto.</p>
        <a className="btn-primary" href="/">Back to my dashboard</a>
      </div>
    )
  }
  return (
    <div className="psn-flow">
      <form className={`card psn-step${step !== 'name' ? ' done' : ''}`} onSubmit={start}>
        <h2><b>1</b> Your RetroAchievements username</h2>
        <p>The name on your profile at retroachievements.org.</p>
        <div className="psn-row">
          <input className="search psn-input" value={username} onChange={e => setUsername(e.target.value)}
            placeholder="e.g. RetroNerd99" autoComplete="off" disabled={busy} maxLength={20} />
          <button className="btn-primary" disabled={busy || username.trim().length < 2}>{step === 'name' ? 'Find me' : 'Change'}</button>
        </div>
      </form>

      {step === 'code' && info && (
        <div className="card psn-step">
          <h2><b>2</b> Prove it’s you</h2>
          <div className="psn-found">
            {info.avatar && <img src={info.avatar} alt="" />}
            <span>Found <b>{info.username}</b></span>
          </div>
          <button type="button" className="psn-code" onClick={copy} title="Copy">
            {info.code} <span>{copied ? '✓ Copied' : 'Copy'}</span>
          </button>
          <ol className="psn-how">
            <li>On retroachievements.org, open <b>Settings → Profile</b> and paste the code into <b>User Motto</b>, then save.</li>
            <li><b>No motto box?</b> Some accounts can’t set one yet. Instead, open your own profile page and post the code as a
              comment on your <b>wall</b>.</li>
            <li>Come back and tap <b>Check</b>. You can remove the code afterwards.</li>
          </ol>
          <button type="button" className="btn-primary" onClick={verify} disabled={busy}>{busy ? 'Checking…' : 'Check'}</button>
        </div>
      )}
      {error && <div className="notice warn psn-error">{error}</div>}
    </div>
  )
}
