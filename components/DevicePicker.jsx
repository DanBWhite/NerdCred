'use client'

import { useState } from 'react'

// Add or remove your handhelds (Retro Corner)
export default function DevicePicker({ devices, mine }) {
  const [on, setOn] = useState(new Set(mine))
  const [busy, setBusy] = useState(null)
  async function toggle(key) {
    const add = !on.has(key)
    setBusy(key)
    try {
      const r = await fetch('/api/me/devices', { method: add ? 'POST' : 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: key }) })
      if (!r.ok) throw new Error()
      const next = new Set(on); add ? next.add(key) : next.delete(key); setOn(next)
      window.location.reload()
    } catch { /* leave as it was */ } finally { setBusy(null) }
  }
  return (
    <div className="dev-picker">
      {devices.map(d => (
        <button key={d.key} type="button" className={`dev-chip${on.has(d.key) ? ' on' : ''}`} aria-pressed={on.has(d.key)} disabled={busy === d.key}
          onClick={() => toggle(d.key)} data-track={`retro: ${on.has(d.key) ? 'remove' : 'add'} device`}>
          {on.has(d.key) ? '✓ ' : '+ '}{d.name}
        </button>
      ))}
    </div>
  )
}
