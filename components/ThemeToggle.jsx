'use client'

import { useEffect, useState } from 'react'

// Signed out: one small sun / moon button for light and dark mode (signed in, it lives in the profile menu).
// Same storage as the profile menu: <html data-theme>, localStorage and the nc_theme cookie.
export default function ThemeToggle() {
  const [theme, setTheme] = useState('dark')
  useEffect(() => { setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark') }, [])
  function flip() {
    const next = theme === 'light' ? 'dark' : 'light'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('nerdcred-theme', next) } catch {}
    document.cookie = `nc_theme=${next}; path=/; max-age=31536000; samesite=lax; secure`
    setTheme(next)
  }
  const toLight = theme !== 'light'
  return (
    <button type="button" className="theme-toggle" onClick={flip}
      aria-label={toLight ? 'Switch to light mode' : 'Switch to dark mode'} title={toLight ? 'Light mode' : 'Dark mode'}>
      {toLight ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      )}
    </button>
  )
}
