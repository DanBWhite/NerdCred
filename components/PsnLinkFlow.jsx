'use client'

import { useState } from 'react'

export default function PsnLinkFlow() {
  const [step, setStep] = useState('name')        // name -> code -> done
  const [onlineId, setOnlineId] = useState('')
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
    const json = await post('/api/link/playstation/start', { onlineId })
    if (json) { setInfo(json); setStep('code') }
  }

  async function verify() {
    const json = await post('/api/link/playstation/verify')
    if (json?.verified) setStep('done')
    else if (json?.error) setError(json.error)
  }

  async function quick() {
    const json = await post('/api/link/playstation/quick')
    if (json?.linked) setStep('quick')
  }

  async function copy() {
    try { await navigator.clipboard.writeText(info.code); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {}
  }

  if (step === 'quick') {
    return (
      <div className="card psn-step">
        <h2>✓ PlayStation linked</h2>
        <p>Your trophies are syncing now — big libraries take a few minutes. They show as <b>unverified</b>, so they don’t
          count toward your cred or the leaderboards yet. Verify any time from <a href="/me/profile#platforms">your Profile</a>.</p>
        <a className="btn-primary" href="/">Back to my dashboard</a>
      </div>
    )
  }

  if (step === 'done') {
    return (
      <div className="card psn-step">
        <h2>✓ PlayStation linked</h2>
        <p>Your trophies are syncing now — big libraries take a few minutes. You can remove the code from your About me.</p>
        <a className="btn-primary" href="/">Back to my dashboard</a>
      </div>
    )
  }

  return (
    <div className="psn-flow">
      <form className={`card psn-step${step !== 'name' ? ' done' : ''}`} onSubmit={start}>
        <h2><b>1</b> Your PSN Online ID</h2>
        <p>The name your friends see on PlayStation, not your email.</p>
        <div className="psn-row">
          <input className="search psn-input" value={onlineId} onChange={e => setOnlineId(e.target.value)}
            placeholder="e.g. NerdHunter_99" autoComplete="off" disabled={busy} maxLength={16} />
          <button className="btn-primary" disabled={busy || onlineId.trim().length < 3}>{step === 'name' ? 'Find me' : 'Change'}</button>
        </div>
        <p className="muted small">Also make sure trophies are public: PlayStation App → Profile → ⚙ → Privacy settings → Gaming history → <b>Anyone</b>.</p>
      </form>

      {step === 'code' && info && (
        <div className="card psn-step">
          <h2><b>2</b> Link it</h2>
          <div className="psn-found">
            {info.avatar && <img src={info.avatar} alt="" />}
            <span>Found <b>{info.onlineId}</b></span>
          </div>
          <button type="button" className="btn-primary" onClick={quick} disabled={busy}>{busy ? 'Linking…' : 'Link now'}</button>
          <p className="muted small">Your trophies show straight away as <b>unverified</b>. To count them toward your cred and
            the leaderboards, verify below now or later.</p>
          <details className="psn-verify">
            <summary>Verify with your About me (for the leaderboard)</summary>
            <button type="button" className="psn-code" onClick={copy} title="Copy">
              {info.code} <span>{copied ? '✓ Copied' : 'Copy'}</span>
            </button>
            <ol className="psn-how">
              <li>On your PS5: <b>Profile → Edit Profile → About me</b>. In the PlayStation App: <b>Profile → Edit profile → About me</b>.</li>
              <li>Paste the code anywhere in it and save.</li>
              <li>Come back and tap <b>Check</b>. It can take a few minutes to show up. You can remove the code afterwards.</li>
            </ol>
            <button type="button" className="btn-ghost" onClick={verify} disabled={busy}>{busy ? 'Checking…' : 'Check'}</button>
          </details>
        </div>
      )}

      {error && <div className="notice warn psn-error">{error}</div>}
    </div>
  )
}
