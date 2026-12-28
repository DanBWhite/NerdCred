'use client'

import { useEffect, useState } from 'react'
import { Chevron } from './Icons'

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
  // Open only when the game runs on at least one of your devices (Deck Verified/Playable, or a Great/OK report);
  // otherwise it stays closed so it doesn't take up the page
  const works = list.filter(d => (d.kind === 'deck' ? ['verified', 'playable'].includes(d.status) : ['great', 'ok'].includes(d.status)))
  return (
    <details className="card dev-compat collapsible" open={works.length > 0}>
      <summary>
        <h3>On your devices <span className="beta-tag">Beta</span></h3>
        <span className="gp-sum">
          <span className={`dc-sum${works.length ? ' works' : ''}`}>
            {works.length ? `Works on ${works.map(d => d.device).join(', ')}` : 'Not reported working on your devices yet'}
          </span>
          <Chevron />
        </span>
      </summary>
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
    </details>
  )
}
