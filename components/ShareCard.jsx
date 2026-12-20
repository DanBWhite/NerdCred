'use client'

import { useState } from 'react'

// Share your card: the phone's share sheet where there is one, else copy the link
export default function ShareCard({ url, name }) {
  const [copied, setCopied] = useState(false)
  async function share() {
    const text = `${name}'s NerdCred card. Join NerdCred and let's compare cred!`
    try {
      if (navigator.share) { await navigator.share({ title: 'My NerdCred card', text, url }); return }
    } catch (e) { if (e?.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {}
  }
  return <button type="button" className="btn-primary" onClick={share} data-track="card: share">{copied ? '✓ Link copied' : 'Share my card'}</button>
}
