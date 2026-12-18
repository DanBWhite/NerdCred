'use client'

import { useEffect, useRef, useState } from 'react'

const OPTIONS = [
  { id: 'auto', label: 'Match my main platform', color: null },
  { id: 'nerdcred', label: 'NerdCred blue', color: '#2bd4ff' },
  { id: 'steam', label: 'Steam', color: '#66c0f4' },
  { id: 'xbox', label: 'Xbox', color: '#3bd16f' },
  { id: 'playstation', label: 'PlayStation', color: '#3d8bff' },
  { id: 'gog', label: 'GOG', color: '#b06bff' },
]

export default function AccentPicker() {
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState('auto')
  const ref = useRef(null)

  useEffect(() => {
    try { setChoice(localStorage.getItem('nerdcred-accent') || 'auto') } catch {}
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  function pick(id) {
    const root = document.documentElement
    try { id === 'auto' ? localStorage.removeItem('nerdcred-accent') : localStorage.setItem('nerdcred-accent', id) } catch {}
    const accent = id === 'auto' ? root.dataset.main : id === 'nerdcred' ? null : id
    if (accent) root.dataset.accent = accent
    else delete root.dataset.accent
    setChoice(id)
    setOpen(false)
  }

  return (
    <div className="accent-picker" ref={ref}>
      <button className="theme-toggle" onClick={() => setOpen(o => !o)} aria-label="Accent colour" title="Accent colour">
        <span className="accent-dot" />
      </button>
      {open && (
        <div className="accent-menu" role="menu">
          {OPTIONS.map(o => (
            <button key={o.id} role="menuitemradio" aria-checked={choice === o.id}
              className={choice === o.id ? 'on' : ''} onClick={() => pick(o.id)}>
              <i style={{ background: o.color || 'conic-gradient(#66c0f4, #3bd16f, #3d8bff, #b06bff, #66c0f4)' }} />
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
