'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import GameArt from './GameArt'
import { pctText } from '@/lib/format'

const pct = p => (p == null ? '' : `${pctText(p)}%`)

// Card background + favourite achievements. Favourites: search your games (platinums and 100% first), open one,
// then star achievements from it. Saves straight away and refreshes the preview.
export default function CardEditor({ themes, theme: initialTheme, pinned: initialPinned, games, max, private: initialPrivate = false }) {
  const router = useRouter()
  const [theme, setTheme] = useState(initialTheme)
  const [priv, setPriv] = useState(initialPrivate)
  const togglePrivate = async () => { const next = !priv; setPriv(next); if (!(await save({ private: next }))) setPriv(!next) }
  const [pinned, setPinned] = useState(initialPinned)        // [{ id, name, game, icon, percent }]
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)                     // game id
  const [lists, setLists] = useState({})                     // game id -> achievements | 'loading' | 'error'
  const [error, setError] = useState(null)

  async function save(body) {
    setError(null)
    const r = await fetch('/api/card', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) { setError(j.error || 'Couldn’t save that'); return false }
    router.refresh(); return true
  }
  const pickTheme = id => { setTheme(id); save({ theme: id }) }
  async function setPins(next) {
    const before = pinned
    setPinned(next)
    if (!(await save({ pins: next.map(p => p.id) }))) setPinned(before)
  }
  const toggle = a => {
    if (pinned.some(p => p.id === a.id)) return setPins(pinned.filter(p => p.id !== a.id))
    if (pinned.length >= max) return setError(`You can pin ${max}. Remove one first.`)
    setPins([...pinned, a])
  }
  async function openGame(id) {
    setOpen(open === id ? null : id)
    if (lists[id] && lists[id] !== 'error') return
    setLists(l => ({ ...l, [id]: 'loading' }))
    try {
      const r = await fetch(`/api/card?game=${id}`)
      const j = await r.json()
      setLists(l => ({ ...l, [id]: r.ok ? j.items : 'error' }))
    } catch { setLists(l => ({ ...l, [id]: 'error' })) }
  }
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (s ? games.filter(g => g.name.toLowerCase().includes(s)) : games).slice(0, 60)
  }, [q, games])

  return (
    <div className="card-editor">
      <h3>Who sees your games</h3>
      <label className="ce-private">
        <input type="checkbox" checked={priv} onChange={togglePrivate} />
        <span><b>Keep my profile private</b><em>{priv ? 'Your card link shows only your card.' : 'Your card link also shows your rank, games and achievements.'}</em></span>
      </label>

      <h3>Background</h3>
      <div className="ce-themes">
        {themes.map(t => (
          <button type="button" key={t.id} className={`ce-theme theme-${t.id}${theme === t.id ? ' on' : ''}`} onClick={() => pickTheme(t.id)} aria-pressed={theme === t.id}>
            <span>{t.name}</span>
          </button>
        ))}
      </div>

      <h3>Favourite achievements <small>{pinned.length}/{max}</small></h3>
      {pinned.length > 0 && (
        <ul className="ce-pinned">
          {pinned.map(p => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.icon ? <img src={p.icon} alt="" /> : <i />}
              <span><b>{p.name}</b><em>{p.game}</em></span>
              <button type="button" onClick={() => toggle(p)} aria-label={`Remove ${p.name}`}>×</button>
            </li>
          ))}
        </ul>
      )}
      <input className="ce-search" type="search" placeholder="Search your games" value={q} onChange={e => setQ(e.target.value)} aria-label="Search your games" />
      {shown.length === 0 ? <p className="muted">{games.length ? 'No games match.' : 'Unlock some achievements first.'}</p> : (
        <ul className="ce-games">
          {shown.map(g => {
            const list = lists[g.id]
            return (
              <li key={g.id} className={open === g.id ? 'open' : ''}>
                <button type="button" className="ce-game" onClick={() => openGame(g.id)} aria-expanded={open === g.id}>
                  <GameArt sources={[g.art?.capsule, g.art?.header].filter(Boolean)} alt="" className="ce-game-art" />
                  <span><b>{g.name}</b><em>{g.unlocked.toLocaleString()} unlocked</em></span>
                  {g.platinum ? <span className="ce-tag plat">🏆 Platinum</span> : g.complete ? <span className="ce-tag gold">★ 100%</span> : null}
                  <span className="ce-chev">{open === g.id ? '▴' : '▾'}</span>
                </button>
                {open === g.id && (
                  <div className="ce-achs">
                    {list === 'loading' || !list ? <p className="muted">Loading…</p>
                      : list === 'error' ? <p className="form-error">Couldn’t load those. Try again.</p>
                      : (
                        <ul>
                          {list.map(a => {
                            const on = pinned.some(p => p.id === a.id)
                            return (
                              <li key={a.id}>
                                <button type="button" className={on ? 'on' : ''} onClick={() => toggle(a)} aria-pressed={on}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  {a.icon ? <img src={a.icon} alt="" /> : <i />}
                                  <span><b>{a.name}</b><em>{a.type ? `${a.type} · ` : ''}{pct(a.percent)}{a.percent != null ? ' of players' : ''}</em></span>
                                  <span className="ce-check">{on ? '★' : '☆'}</span>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {games.length > shown.length && !q && <p className="muted small">Showing 60 of {games.length}. Search to find the rest.</p>}
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}
