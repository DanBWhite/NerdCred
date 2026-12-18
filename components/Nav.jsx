import ProfileMenu from './ProfileMenu'
import { HomeIcon, CompassIcon, LibraryIcon } from './Icons'
import { MenuButton, SearchButton } from './MobileNav'

export default function Nav({ user, canSignIn, active = 'dashboard' }) {
  return (
    <nav className="nav">
      <div className="mnav-left">
        <MenuButton user={user} canSignIn={canSignIn} active={active} />
        <SearchButton />
      </div>
      <a className="logo" href={user ? '/explore' : '/'}>nerd<b>cred</b></a>
      <div className="nav-links">
        {user ? (
          <>
            <a href="/" className={active === 'dashboard' ? 'on' : ''} title="My cred"><HomeIcon /><span>My cred</span></a>
            <a href="/explore" className={active === 'explore' ? 'on' : ''} title="Explore"><CompassIcon /><span>Explore</span></a>
            <a href="/me/games" className={active === 'library' ? 'on' : ''} title="Library"><LibraryIcon /><span>Library</span></a>
          </>
        ) : (
          <a href="/" className="on"><CompassIcon /><span>Explore</span></a>
        )}
      </div>
      <div className="cats">
        <span className="cat on">Games</span>
        <span className="cat">Books <span className="soon">· soon</span></span>
        <span className="cat">Movies <span className="soon">· soon</span></span>
      </div>
      <input className="search desk-search" placeholder="Search games, franchises, friends…" aria-label="Search" />
      <div className="mnav-right">
        {!user && canSignIn && <a className="signin" href="/api/auth/login">Sign in</a>}
        <ProfileMenu user={user} founding={Boolean(user?.founding)} />
      </div>
    </nav>
  )
}
