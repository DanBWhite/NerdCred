'use client'

import { useState } from 'react'

// "Sync all now": starts a sync on every linked platform at once, then reloads when they've all finished.
// Each platform still has its own "Sync now" below.
export default function SyncAllButton({ platforms = [] }) {
  const [state, setState] = useState('idle')   // idle | running | error
  const [note, setNote] = useState('')

  async function syncAll() {
    setState('running'); setNote(`Syncing ${platforms.length} platform${platforms.length === 1 ? '' : 's'}…`)
    const started = await Promise.all(platforms.map(p => fetch(`/api/sync/${p}`, { method: 'POST' }).then(r => r.ok).catch(() => false)))
    if (!started.some(Boolean)) { setState('error'); setNote('Could not start a sync. Try again in a minute.'); return }
    const waiting = platforms.filter((p, i) => started[i])
    const t = setInterval(async () => {
      const states = await Promise.all(waiting.map(p => fetch(`/api/sync/${p}`, { cache: 'no-store' }).then(r => r.json()).catch(() => null)))
      if (states.every(s => s && s.sync_status !== 'running')) { clearInterval(t); window.location.reload() }
    }, 5000)
  }

  if (!platforms.length) return null
  return (
    <div className="sync-all">
      <button type="button" className="btn-primary sync-all-btn" onClick={syncAll} disabled={state === 'running'}>
        {state === 'running' ? 'Syncing all…' : 'Sync all now'}
      </button>
      {note && <div className={`sync-msg${state === 'error' ? ' warn' : ''}`}>{note}</div>}
    </div>
  )
}
