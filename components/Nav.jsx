import ThemeToggle from './ThemeToggle'
import ProfileMenu from './ProfileMenu'
import { GamepadIcon, HomeIcon, CompassIcon, LibraryIcon, TagIcon, ChatIcon, TrophyIcon } from './Icons'
import { MenuButton, SearchButton } from './MobileNav'
import SearchBox from './SearchBox'
import BrandBadge, { SECTION_FOR, DEFAULT_SECTION } from './BrandBadge'

export default function Nav({ user, canSignIn, active = 'dashboard' }) {
  return (
    <nav className="nav">
      <div className="mnav-left">
        <MenuButton user={user} canSignIn={canSignIn} active={active} />
        <span className="search-left"><SearchButton /></span>   {/* phones: search sits next to the menu */}
      </div>
      <a className="logo" href={user ? '/' : '/explore'}><BrandBadge section={SECTION_FOR[active] || DEFAULT_SECTION} neon size={30} /><span className="logo-neon">NERD<b>CRED</b></span></a>
      <div className="nav-links">
        {user ? (
          <>
            <a href="/" data-track="nav: My cred" className={active === 'dashboard' ? 'on' : ''} title="My cred"><HomeIcon /><span>My cred</span></a>
            <a href="/explore" data-track="nav: Explore" className={active === 'explore' ? 'on' : ''} title="Explore"><CompassIcon /><span>Explore</span></a>
            <a href="/me/games" data-track="nav: Library" className={['library', 'achievements', 'wishlist', 'profile'].includes(active) ? 'on' : ''} title="Library"><LibraryIcon /><span>Library</span></a>
            <a href="/hunt" data-track="nav: Hunters" className={active === 'hunt' ? 'on' : ''} title="Hunters"><TrophyIcon /><span>Hunters</span></a>
            <a href="/deals" data-track="nav: Deals" className={active === 'deals' ? 'on' : ''} title="Deals"><TagIcon /><span>Deals</span></a>
            <a href="/community" data-track="nav: Community" className={active === 'community' ? 'on' : ''} title="Community"><ChatIcon /><span>Community</span></a>
            <a href="/retro" data-track="nav: Retro Corner" className={active === 'retro' ? 'on' : ''} title="Retro Corner (beta)"><GamepadIcon /><span>Retro Corner <em className="beta-tag">Beta</em></span></a>
          </>
        ) : (
          <>
            <a href="/" className={['deals', 'community'].includes(active) ? '' : 'on'}><CompassIcon /><span>Explore</span></a>
            <a href="/deals" className={active === 'deals' ? 'on' : ''}><TagIcon /><span>Deals</span></a>
            <a href="/community" className={active === 'community' ? 'on' : ''}><ChatIcon /><span>Community</span></a>
          </>
        )}
      </div>
      <div className="cats">
        <span className="cat on">Games</span>
        <span className="cat">Books <span className="soon">· soon</span></span>
        <span className="cat">Movies <span className="soon">· soon</span></span>
      </div>
      <SearchBox className="desk-search" />
      <div className="mnav-right">
        <span className="search-right"><SearchButton /></span>   {/* desktop: search icon on the right */}
        {/* Signed out: light/dark toggle, then Sign in on the far right. Signed in: the profile menu */}
        {user ? <ProfileMenu user={user} founding={Boolean(user?.founding)} /> : <>
          <ThemeToggle />
          {canSignIn && <a className="signin" href="/api/auth/login">Sign in</a>}
        </>}
      </div>
    </nav>
  )
}
