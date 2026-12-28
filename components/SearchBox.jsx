'use client'

import { useEffect, useRef, useState } from 'react'

// Search-as-you-type for games. Results open the game page.
// "Steam · PS5 · PS4": where the game is, IGDB's list if we have it, else its platform plus PlayStation Store consoles
function whereOf(r) {
  if (r.platforms?.length) return r.platforms.slice(0, 4).join(' · ')
  const consoles = [...(r.ps?.consoles || []), ...(r.xbox?.consoles || []).filter(c => c !== 'PC')]
  const pass = r.xbox?.gamePass ? ' · Game Pass' : ''
  if (r.platform === 'playstation' || r.platform === 'xbox') return (consoles.length ? consoles.join(' · ') : r.platform === 'xbox' ? 'Xbox' : 'PlayStation') + pass
  return ['Steam', ...consoles].join(' · ') + pass
}

export default function SearchBox({ className = '', autoFocus = false, onEscape }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef(null)
  const box = useRef(null)

  useEffect(() => { if (autoFocus) input.current?.focus() }, [autoFocus])
  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) { setResults([]); setBusy(false); return }
    setBusy(true)
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        const json = await r.json()
        setResults(json.results || []); setActive(-1); setOpen(true)
      } catch {} finally { setBusy(false) }
    }, 250)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [q])
  useEffect(() => {
    const close = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  function onKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(i => Math.min(results.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(-1, i - 1)) }
    else if (e.key === 'Enter') {
      const pick = results[active >= 0 ? active : 0]
      if (pick) window.location.href = pick.href
    } else if (e.key === 'Escape') { setOpen(false); onEscape?.() }
  }

  const term = q.trim()
  return (
    <div className={`searchbox ${className}`} ref={box}>
      <input ref={input} className="search" type="search" value={q} placeholder="Search games…" aria-label="Search games"
        role="combobox" aria-expanded={open && term.length >= 2} aria-controls="search-results" autoComplete="off"
        onChange={e => setQ(e.target.value)} onFocus={() => term.length >= 2 && setOpen(true)} onKeyDown={onKey} />
      {open && term.length >= 2 && (
        <ul className="search-results" id="search-results" role="listbox">
          {results.map((r, i) => (
            <li key={`${r.platform}:${r.externalId}`} role="option" aria-selected={i === active}>
              <a href={r.href} data-track="search result" className={i === active ? 'on' : ''} onMouseEnter={() => setActive(i)}>
                {r.image ? <img src={r.image} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden' }} /> : <span className="sr-img" />}
                <span className="sr-main">
                  <b>{r.name}</b>
                  <em>{whereOf(r)}{r.year ? ` · ${r.year}` : ''}{r.achievements ? ` · ${r.achievements} achievements` : ''}</em>
                </span>
                {(r.price || r.ps || r.xbox) && (() => {
                  const p = r.price || r.ps || r.xbox   // no Steam price → the PlayStation Store's, then the Xbox Store's
                  return <span className="price">{p.discount ? <span className="disc">-{p.discount}%</span> : null}<b>{p.text}</b>{!r.price && <small className="sr-store">{p === r.ps ? 'PS Store' : 'Xbox Store'}</small>}</span>
                })()}
              </a>
            </li>
          ))}
          {!busy && results.length === 0 && <li className="sr-empty">No games found for “{term}”</li>}
          {busy && results.length === 0 && <li className="sr-empty">Searching…</li>}
        </ul>
      )}
    </div>
  )
}
