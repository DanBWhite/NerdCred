'use client'

import { useEffect } from 'react'

// Tints the site to the member's main platform, unless they've picked a colour themselves.
export default function AccentSync({ mainPlatform }) {
  useEffect(() => {
    const root = document.documentElement
    if (mainPlatform) root.dataset.main = mainPlatform
    else delete root.dataset.main
    try { mainPlatform ? localStorage.setItem('nerdcred-main', mainPlatform) : localStorage.removeItem('nerdcred-main') } catch {}
    let chosen = null
    try { chosen = localStorage.getItem('nerdcred-accent') } catch {}
    if (!chosen || chosen === 'auto') {
      if (mainPlatform) root.dataset.accent = mainPlatform
      else delete root.dataset.accent
    }
    window.dispatchEvent(new Event('nerdcred-accent'))
  }, [mainPlatform])
  return null
}
