'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

// Background + pinned achievements for your cred card. Saves straight away, then refreshes the preview.
export default function CardEditor({ themes, theme: initialTheme, pins: initialPins, choices, max }) {
  const router = useRouter()
  const [theme, setTheme] = useState(initialTheme)
  const [pins, setPins] = useState(initialPins)
  const [error, setError] = useState(null)
  async function save(body) {
    setError(null)
    const r = await fetch('/api/card', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) setError(j.error || 'Couldn’t save that')
    else router.refresh()
  }
  const pickTheme = id => { setTheme(id); save({ theme: id }) }
  const togglePin = id => {
    const next = pins.includes(id) ? pins.filter(p => p !== id) : pins.length >= max ? pins : [...pins, id]
    if (next === pins) { setError(`You can pin ${max}. Unpin one first.`); return }
    setPins(next); save({ pins: next })
  }
  return (
    <div className="card-editor">
      <h3>Background</h3>
      <div className="ce-themes">
        {themes.map(t => (
          <button type="button" key={t.id} className={`ce-theme theme-${t.id}${theme === t.id ? ' on' : ''}`} onClick={() => pickTheme(t.id)} aria-pressed={theme === t.id}>
            <span>{t.name}</span>
          </button>
        ))}
      </div>
      <h3>Favourite achievements <small>{pins.length}/{max}</small></h3>
      {choices.length === 0 ? <p className="muted">Unlock some achievements and your rarest show up here to pin.</p> : (
        <ul className="ce-pins">
          {choices.map(c => (
            <li key={c.id}>
              <button type="button" className={pins.includes(c.id) ? 'on' : ''} onClick={() => togglePin(c.id)} aria-pressed={pins.includes(c.id)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.icon ? <img src={c.icon} alt="" /> : <i />}
                <span><b>{c.name}</b><em>{c.game}{c.percent != null ? ` · ${c.percent < 1 ? c.percent.toFixed(2) : c.percent.toFixed(1)}%` : ''}</em></span>
                <span className="ce-check">{pins.includes(c.id) ? '★' : '☆'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}
