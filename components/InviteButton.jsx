'use client'

import { useState } from 'react'

export default function InviteButton({ url, compact = false, className }) {
  const [copied, setCopied] = useState(false)
  async function invite() {
    const text = 'Think you out-nerd me? See how your achievements stack up on NerdCred.'
    try {
      if (navigator.share) { await navigator.share({ title: 'NerdCred', text, url }); return }
    } catch { /* cancelled: fall through to copy */ }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      window.prompt('Copy your invite link:', url)
    }
  }
  return (
    <button className={className || (compact ? 'invite-btn compact' : 'invite-btn')} onClick={invite}>
      {copied ? '✓ Link copied' : '+ Invite friends'}
    </button>
  )
}
