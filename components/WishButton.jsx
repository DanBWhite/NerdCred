'use client'

import { useState } from 'react'
import { HeartIcon } from './Icons'

// Heart toggle: add/remove a game from your wish list. Signed out -> sign in.
export default function WishButton({ platform, externalId, name, initial = false, signedIn = true, compact = false, label = null }) {
  const [wished, setWished] = useState(initial)
  const [busy, setBusy] = useState(false)
  if (!signedIn) {
    return <a className={`wish-btn${compact ? ' compact' : ''}`} href="/api/auth/login" title="Sign in to use your wish list"><HeartIcon size={18} />{!compact && 'Wish list'}</a>
  }
  async function toggle(e) {
    e.preventDefault(); e.stopPropagation()
    const next = !wished
    setWished(next); setBusy(true)
    try {
      const r = await fetch('/api/wishlist', { method: next ? 'POST' : 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, externalId, name }) })
      if (!r.ok) throw new Error()
    } catch { setWished(!next) } finally { setBusy(false) }
  }
  return (
    <button type="button" data-track={wished ? 'wish list: remove' : 'wish list: add'} className={`wish-btn${wished ? ' on' : ''}${compact ? ' compact' : ''}`} onClick={toggle} disabled={busy}
      aria-pressed={wished} title={wished ? 'Remove from wish list' : 'Add to wish list'}>
      <HeartIcon size={18} filled={wished} />{!compact && (wished ? (label ? `${label} ✓` : 'On your wish list') : (label || 'Add to wish list'))}
    </button>
  )
}
