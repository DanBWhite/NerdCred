'use client'

import { useState } from 'react'
import { Chevron } from './Icons'

// "Game guide" on a game page: tap to open the top whole-game (100%) guide video, plus YouTube and web search links
export default function GameGuide({ name }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState(null)
  function toggle() {
    setOpen(o => !o)
    if (!state) {
      setState({ loading: true })
      fetch(`/api/guides/game?name=${encodeURIComponent(name)}`).then(r => r.json()).then(setState).catch(() => setState({ error: true }))
    }
  }
  const v = state?.video
  return (
    <section className="card game-guide">
      <button type="button" className="gg-head" aria-expanded={open} onClick={toggle} data-track="game guide">
        <h3>Game guide <span>a full 100% walkthrough</span></h3>
        <span className={`gg-chev${open ? ' up' : ''}`}><Chevron /></span>   {/* same caret as every other drop-down */}
      </button>
      {open && (
        <div className="guide">
          {state?.loading ? <p className="muted small">Finding a guide…</p> : v ? (
            <>
              <div className="guide-video">
                <iframe src={`https://www.youtube-nocookie.com/embed/${v.videoId}`} title={v.title || 'Game guide'} loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
              </div>
              <p className="muted small">{v.title} · {v.channel}</p>
            </>
          ) : (
            <p className="muted small">{state?.busy ? 'We’ve hit today’s video lookups — try again tomorrow, or use the links below.' : 'No video guide found yet — try the links below.'}</p>
          )}
          <div className="guide-links">
            {(state?.links || []).map(l => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>)}
          </div>
        </div>
      )}
    </section>
  )
}
