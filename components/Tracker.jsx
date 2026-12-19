'use client'

import { useEffect } from 'react'

// First-party analytics: one beacon per page view, one per click on anything with data-track,
// and browser errors. A random visitor id lives in localStorage; nothing personal is sent.
function visitor() {
  try {
    let v = localStorage.getItem('nc_vid')
    if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('nc_vid', v) }
    return v
  } catch { return null }
}
function beacon(body) {
  const data = JSON.stringify({ ...body, visitor: visitor(), path: location.pathname })
  try { navigator.sendBeacon?.('/api/track', new Blob([data], { type: 'application/json' })) || fetch('/api/track', { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'application/json' } }) } catch {}
}

export default function Tracker() {
  useEffect(() => {
    if (navigator.webdriver) return
    beacon({ kind: 'view' })
    const onClick = e => { const el = e.target.closest?.('[data-track]'); if (el) beacon({ kind: 'click', target: el.getAttribute('data-track') }) }
    let errors = 0
    const onError = e => { if (errors++ < 5) beacon({ kind: 'error', message: String(e.message || e.reason?.message || e.reason || 'Unknown error').slice(0, 500), stack: String(e.error?.stack || e.reason?.stack || '').slice(0, 4000) }) }
    document.addEventListener('click', onClick, true)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onError)
    return () => { document.removeEventListener('click', onClick, true); window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onError) }
  }, [])
  return null
}
