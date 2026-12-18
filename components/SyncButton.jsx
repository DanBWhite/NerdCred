'use client'

import { useEffect, useState } from 'react'

export default function SyncButton({ platform = 'steam', initialStatus, initialMessage }) {
  const [status, setStatus] = useState(initialStatus)
  const [message, setMessage] = useState(initialMessage)

  // While a sync runs, check every 5 seconds and reload the page when it finishes
  useEffect(() => {
    if (status !== 'running') return
    const t = setInterval(async () => {
      try {
        const r = await fetch(`/api/sync/${platform}`, { cache: 'no-store' })
        if (!r.ok) return
        const s = await r.json()
        setMessage(s?.sync_message)
        if (s?.sync_status !== 'running') {
          clearInterval(t)
          window.location.reload()
        }
      } catch {}
    }, 5000)
    return () => clearInterval(t)
  }, [status, platform])

  async function syncNow() {
    setStatus('running')
    setMessage('Starting sync…')
    const r = await fetch(`/api/sync/${platform}`, { method: 'POST' })
    const s = await r.json().catch(() => ({}))
    if (!r.ok) { setStatus('error'); setMessage(s.error || 'Could not start sync') }
  }

  const running = status === 'running'
  return (
    <div className="sync">
      {message && <div className={`sync-msg ${status === 'private' || status === 'error' ? 'warn' : ''}`}>{message}</div>}
      <button className="sync-btn" onClick={syncNow} disabled={running}>
        {running ? 'Syncing…' : 'Sync now'}
      </button>
    </div>
  )
}
