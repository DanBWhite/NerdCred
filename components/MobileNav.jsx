'use client'

import BrandBadge from './BrandBadge'
import { useEffect, useState } from 'react'
import SearchBox from './SearchBox'
import { MenuIcon, SearchIcon, CloseIcon, HomeIcon, CompassIcon, TrophyIcon, GamepadIcon, ShieldIcon, HeartIcon, TagIcon, UsersIcon } from './Icons'

// Phone/tablet nav pieces (Humble-style): ☰ menu drawer + search icon on the left. Hidden on desktop by CSS.
export function MenuButton({ user, canSignIn, active }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open])

  const link = (href, Icon, label, key) => (
    <a href={href} data-track={`menu: ${label}`} className={active === key ? 'on' : ''} onClick={() => setOpen(false)}><Icon size={18} />{label}</a>
  )
  return (
    <>
      <button className="mnav-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(true)}><MenuIcon size={22} /></button>
      {open && <div className="drawer-scrim" onClick={() => setOpen(false)} />}
      <aside className={`drawer${open ? ' open' : ''}`} aria-hidden={!open} aria-label="Pages">
        <div className="drawer-head">
          <a className="logo" href={user ? '/explore' : '/'}><BrandBadge neon size={26} /><span className="logo-neon">NERD<b>CRED</b></span></a>
          <button className="mnav-btn" aria-label="Close menu" onClick={() => setOpen(false)}><CloseIcon size={22} /></button>
        </div>
        {user ? (
          <>
            <div className="drawer-label">You</div>
            {link('/', HomeIcon, 'My cred', 'dashboard')}
            {link('/me/achievements', TrophyIcon, 'Achievements', 'achievements')}
            {link('/me/games', GamepadIcon, 'Games', 'library')}
            {link('/me/wishlist', HeartIcon, 'Wish list', 'wishlist')}
            {link('/friends', UsersIcon, 'Friends', 'friends')}
            {/* Most-used first. Community is hidden from the menu until the site has more members (the page still works) */}
            <div className="drawer-label">Discover</div>
            {link('/deals', TagIcon, 'Deals', 'deals')}
            {link('/free-games', TagIcon, 'Free games', 'free')}
            {link('/hunt', TrophyIcon, 'Hunters', 'hunt')}
            {link('/explore', CompassIcon, 'Explore', 'explore')}
            <a href="/retro" data-track="menu: Retro Corner" className={active === 'retro' ? 'on' : ''} onClick={() => setOpen(false)}><GamepadIcon size={18} />Retro Corner <em className="beta-tag">Beta</em></a>
          </>
        ) : (
          <>
            <div className="drawer-label">Discover</div>
            {link('/deals', TagIcon, 'Deals', 'deals')}
            {link('/free-games', TagIcon, 'Free games', 'free')}
            {link('/hunt', TrophyIcon, 'Hunters', 'hunt')}
            {link('/', CompassIcon, 'Explore', 'explore')}
            <a href="/#how" onClick={() => setOpen(false)}><HomeIcon size={18} />How it works</a>
          </>
        )}
        <div className="drawer-label">Categories</div>
        <div className="drawer-cats">
          <span className="cat on">Games</span>
          <span className="cat">Books <span className="soon">· soon</span></span>
          <span className="cat">Movies <span className="soon">· soon</span></span>
        </div>
        <div className="drawer-foot">
          <a href="/about" onClick={() => setOpen(false)}><CompassIcon size={16} />About NerdCred</a>
          <a href="/privacy" onClick={() => setOpen(false)}><ShieldIcon size={16} />Privacy &amp; your data</a>
          {!user && canSignIn && <a className="btn-primary drawer-signin" href="/api/auth/login">Sign in free</a>}
        </div>
      </aside>
    </>
  )
}

export function SearchButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="mnav-btn" aria-label="Search" aria-expanded={open} onClick={() => setOpen(o => !o)}><SearchIcon size={21} /></button>
      {open && (
        <div className="msearch">
          <SearchBox autoFocus onEscape={() => setOpen(false)} />
          <button className="mnav-btn" aria-label="Close search" onClick={() => setOpen(false)}><CloseIcon size={20} /></button>
        </div>
      )}
    </>
  )
}
