'use client'

import { useEffect, useRef, useState } from 'react'

// Pull down from the top to reload — only when NerdCred runs as the installed app (Add to Home Screen / desktop app),
// where iPhone gives no pull-to-refresh of its own. In a normal browser tab this renders nothing.
const TRIGGER = 70   // px of pull that reloads on release
const MAX = 110

export default function PullToRefresh() {
  const [on, setOn] = useState(false)
  const [pull, setPull] = useState(0)
  const [loading, setLoading] = useState(false)
  const start = useRef(null)

  useEffect(() => {
    const standalone = window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches
    if (!standalone) return
    setOn(true)
    // a pull only starts at the very top, with one finger, and not inside an open dialog or a sideways scroller
    const down = e => {
      if (window.scrollY > 0 || e.touches.length !== 1 || e.target.closest?.('dialog[open], .drawer, [data-no-ptr]')) { start.current = null; return }
      start.current = e.touches[0].clientY
    }
    const move = e => {
      if (start.current == null) return
      const dy = e.touches[0].clientY - start.current
      if (dy <= 0 || window.scrollY > 0) { setPull(0); return }
      setPull(Math.min(MAX, dy * 0.5))   // resistance: the circle moves at half the finger's speed
    }
    const up = () => {
      if (start.current == null) return
      start.current = null
      setPull(p => {
        if (p >= TRIGGER) { setLoading(true); window.location.reload() }
        return p >= TRIGGER ? TRIGGER : 0
      })
    }
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('touchend', up)
    window.addEventListener('touchcancel', up)
    return () => {
      window.removeEventListener('touchstart', down); window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', up); window.removeEventListener('touchcancel', up)
    }
  }, [])

  if (!on || (!pull && !loading)) return null
  const ready = pull >= TRIGGER
  return (
    <div className={`ptr${ready ? ' ready' : ''}${loading ? ' loading' : ''}`} style={{ transform: `translate(-50%, ${pull - 44}px)` }} aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
        style={loading ? undefined : { transform: `rotate(${pull * 4}deg)` }}>
        <path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v5h-5" />
      </svg>
    </div>
  )
}
