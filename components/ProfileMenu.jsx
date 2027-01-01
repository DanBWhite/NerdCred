'use client'

import UserAvatar from './UserAvatar'

import { StarIcon, HomeIcon, TrophyIcon, GamepadIcon, CompassIcon, HeartIcon, ShieldIcon, TagIcon } from './Icons'

import { useEffect, useRef, useState } from 'react'

const ACCENTS = [
  { id: 'auto', label: 'Match my main platform', color: null },
  { id: 'nerdcred', label: 'NerdCred blue', color: '#2bd4ff' },
  { id: 'steam', label: 'Steam', color: '#66c0f4' },
  { id: 'xbox', label: 'Xbox', color: '#3bd16f' },
  { id: 'playstation', label: 'PlayStation', color: '#3d8bff' },
  { id: 'retro', label: 'RetroAchievements gold', color: '#f5b335' },
  { id: 'gog', label: 'GOG', color: '#b06bff' },
]

const Sun = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <circle cx="12" cy="12" r="4.5" fill="currentColor" />
    <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </g>
  </svg>
)
const Moon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path fill="currentColor" d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a.6.6 0 0 0-.8-.7A9.5 9.5 0 1 0 21.2 15.4a.6.6 0 0 0-.7-.8Z" />
  </svg>
)
const Gear = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4-2-1.6ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z" transform="translate(-1 0)" />
  </svg>
)

// Your initial (or a gear when signed out) opens a menu with appearance settings and account links.
export default function ProfileMenu({ user, founding = false }) {
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState('dark')
  const [accent, setAccent] = useState('auto')
  const [alertCount, setAlertCount] = useState(0)
  useEffect(() => {
    if (!user?.is_mod) return
    fetch('/api/admin/alerts').then(r => (r.ok ? r.json() : null)).then(a => a && setAlertCount((a.errors || 0) + (a.flags || 0))).catch(() => {})
  }, [user?.is_mod])
  const ref = useRef(null)

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
    try { setAccent(localStorage.getItem('nerdcred-accent') || 'auto') } catch {}
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('click', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc) }
  }, [])

  function pickTheme(next) {
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('nerdcred-theme', next) } catch {}
    document.cookie = `nc_theme=${next}; path=/; max-age=31536000; samesite=lax; secure`
    setTheme(next)
  }

  function pickAccent(id) {
    const root = document.documentElement
    try { id === 'auto' ? localStorage.removeItem('nerdcred-accent') : localStorage.setItem('nerdcred-accent', id) } catch {}
    const value = id === 'auto' ? root.dataset.main : id === 'nerdcred' ? null : id
    if (value) root.dataset.accent = value
    else delete root.dataset.accent
    document.cookie = `nc_accent=${value || 'none'}; path=/; max-age=31536000; samesite=lax; secure`
    setAccent(id)
  }

  const initial = (user?.display_name || '?').charAt(0).toUpperCase()
  const accents = user ? ACCENTS : ACCENTS.filter(a => a.id !== 'auto')

  return (
    <div className="profile-menu" ref={ref}>
      <button
        className={user ? 'avatar avatar-btn' : 'theme-toggle'}
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu" aria-expanded={open}
        aria-label={user ? 'Profile and settings' : 'Settings'}
        title={user ? (user.email || user.display_name) : 'Settings'}
      >
        {user ? <UserAvatar user={user} size={34} /> : <Gear />}
        {alertCount > 0 && <i className="alert-dot" aria-label={`${alertCount} admin alerts`} />}
      </button>

      {open && (
        <div className="pm-panel" role="menu">
          {user && (
            <div className="pm-head">
              <div className="avatar pm-avatar"><UserAvatar user={user} size={40} /></div>
              <div className="pm-who">
                <div className="pm-name">{user.display_name}</div>
                {user.email && <div className="pm-email">{user.email}</div>}
                {founding && <div className="pm-founding">★ Founding Hunter</div>}
              </div>
            </div>
          )}

          {user && (
            <nav className="pm-nav" aria-label="Your pages">
              <a href="/"><HomeIcon size={16} />My cred</a>
              <a href="/me/profile"><TrophyIcon size={16} />Profile, titles & platforms</a>
              <a href="/me/card"><StarIcon size={16} />My cred card</a>
              <a href="/me/achievements"><TrophyIcon size={16} />Achievements</a>
              <a href="/me/games"><GamepadIcon size={16} />Games</a>
              <a href="/me/wishlist"><HeartIcon size={16} />Wish list</a>
              <a href="/explore"><CompassIcon size={16} />Explore</a>
              <a href="/free-games"><TagIcon size={16} />Free games</a>
              <a href="/about"><CompassIcon size={16} />About</a>
              {user.is_mod && (
                <a href={user.is_admin ? '/admin' : '/admin/community'} className="pm-admin">
                  <ShieldIcon size={16} />{user.is_admin ? 'Admin' : 'Moderation'}{alertCount > 0 && <em>{alertCount}</em>}
                </a>
              )}
            </nav>
          )}

          <div className="pm-section">
            <div className="pm-label">Appearance</div>
            <div className="pm-seg" role="radiogroup" aria-label="Theme">
              <button role="radio" aria-checked={theme === 'light'} className={theme === 'light' ? 'on' : ''} onClick={() => pickTheme('light')}>
                <Sun /> Light
              </button>
              <button role="radio" aria-checked={theme === 'dark'} className={theme === 'dark' ? 'on' : ''} onClick={() => pickTheme('dark')}>
                <Moon /> Dark
              </button>
            </div>
          </div>

          <div className="pm-section">
            <div className="pm-label">Colour</div>
            <div className="pm-accents" role="radiogroup" aria-label="Accent colour">
              {accents.map(a => {
                const on = accent === a.id || (!user && a.id === 'nerdcred' && accent === 'auto')
                return (
                  <button key={a.id} role="radio" aria-checked={on} className={on ? 'on' : ''} onClick={() => pickAccent(a.id)}>
                    <i style={{ background: a.color || 'conic-gradient(#66c0f4, #3bd16f, #3d8bff, #b06bff, #66c0f4)' }} />
                    {a.label}
                    {on && <span className="pm-check">✓</span>}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="pm-links">
            <a href="/privacy">Privacy &amp; your data</a>
            {user
              ? <a href="/api/auth/logout" className="pm-signout">Sign out</a>
              : <a href="/api/auth/login" className="pm-signout">Sign in</a>}
          </div>
        </div>
      )}
    </div>
  )
}
