'use client'

import { useState } from 'react'

// Your handhelds (Retro Corner): the ones you've added as small chips (× removes), and a compact
// "+ Add a device" drop-down with a checklist to pick one or more — no big grid of every device.
export default function DevicePicker({ devices, mine }) {
  const [on, setOn] = useState(new Set(mine))
  const [busy, setBusy] = useState(false)
  async function change(key, add) {
    setBusy(true)
    try {
      const r = await fetch('/api/me/devices', { method: add ? 'POST' : 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: key }) })
      if (!r.ok) throw new Error()
      const next = new Set(on); add ? next.add(key) : next.delete(key); setOn(next)
      return true
    } catch { return false } finally { setBusy(false) }
  }
  const names = Object.fromEntries(devices.map(d => [d.key, d.name]))
  return (
    <div className="dev-picker">
      {[...on].map(key => (
        <span key={key} className="dev-chip on">
          {names[key]}
          <button type="button" aria-label={`Remove ${names[key]}`} disabled={busy}
            onClick={async () => { if (await change(key, false)) window.location.reload() }} data-track="retro: remove device">×</button>
        </span>
      ))}
      <details className="dev-add">
        <summary className="dev-chip">+ Add a device</summary>
        <div className="dev-menu" role="group" aria-label="Choose your devices">
          {/* Grouped by brand so a long list stays easy to scan */}
          {[...new Set(devices.map(d => d.brand || 'Other'))].map(brand => (
            <fieldset key={brand} className="dev-brand">
              <legend>{brand}</legend>
              {devices.filter(d => (d.brand || 'Other') === brand).map(d => (
                <label key={d.key}>
                  <input type="checkbox" checked={on.has(d.key)} disabled={busy} onChange={e => change(d.key, e.target.checked)} />
                  {d.name.replace(new RegExp(`^${brand} `), '')}
                </label>
              ))}
            </fieldset>
          ))}
          <button type="button" className="btn dev-done" onClick={() => window.location.reload()}>Done</button>
        </div>
      </details>
    </div>
  )
}
