'use client'

import { useEffect, useState } from 'react'

const DECK = { verified: ['great', 'Verified'], playable: ['ok', 'Playable'], unsupported: ['bad', 'Unsupported'], unknown: ['none', 'Not rated yet'] }

// "On your devices" box on a game page (Retro Corner, beta): loads after the page, so it never slows it down
export default function DeviceCompat({ name, appid }) {
  const [list, setList] = useState(null)
  useEffect(() => {
    let live = true
    const q = new URLSearchParams({ name, ...(appid ? { appid } : {}) })
    fetch(`/api/compat?${q}`).then(r => r.json()).then(j => live && setList(j.devices || [])).catch(() => live && setList([]))
    return () => { live = false }
  }, [name, appid])
  if (!list || !list.length) return null
  return (
    <section className="card dev-compat">
      <h3>On your devices <span className="beta-tag">Beta</span></h3>
      <ul>
        {list.map(d => {
          const [tone, text] = d.kind === 'deck' ? DECK[d.status] || DECK.unknown
            : d.status === 'great' || d.status === 'ok' || d.status === 'bad'
              ? [d.status, `${d.label}${d.emulator ? ` · ${d.emulator}` : ''}${d.on && !d.device?.endsWith(d.on) ? ` · on ${d.on}` : ''}`]
              : ['none', d.status === 'none' ? 'No reports for this chip yet' : 'Couldn’t check right now']
          return (
            <li key={d.key}>
              <b>{d.device}</b>
              <span className={`dc-pill ${tone}`}>{text}</span>
              {d.kind === 'emuready' && <a href={d.link} target="_blank" rel="noopener noreferrer" className="muted small">{d.reports > 1 ? `${d.reports} reports` : 'EmuReady'} ↗</a>}
              {d.kind === 'deck' && <span className="muted small">Valve rating</span>}
            </li>
          )
        })}
      </ul>
      <p className="muted small">Steam Deck ratings from Valve · handheld reports from <a href="https://www.emuready.com" target="_blank" rel="noopener noreferrer">EmuReady</a>, by players. <a href="/retro">Retro Corner</a></p>
    </section>
  )
}
