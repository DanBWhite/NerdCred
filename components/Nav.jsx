import ProfileMenu from './ProfileMenu'

export default function Nav({ user, canSignIn, active = 'dashboard' }) {
  return (
    <nav className="nav">
      <a className="logo" href={user ? '/explore' : '/'}>nerd<b>cred</b></a>
      <div className="nav-links">
        {user ? (
          <>
            <a href="/" className={active === 'dashboard' ? 'on' : ''}>Dashboard</a>
            <a href="/explore" className={active === 'explore' ? 'on' : ''}>Explore</a>
            <a href="/me/games" className={active === 'library' ? 'on' : ''}>Library</a>
          </>
        ) : (
          <a href="/" className="on">Explore</a>
        )}
      </div>
      <div className="cats">
        <span className="cat on">Games</span>
        <span className="cat">Books <span className="soon">· soon</span></span>
        <span className="cat">Movies <span className="soon">· soon</span></span>
      </div>
      <input className="search" placeholder="Search games, franchises, friends…" aria-label="Search" />
      {!user && canSignIn && <a className="signin" href="/api/auth/login">Sign in</a>}
      <ProfileMenu user={user} founding={Boolean(user?.founding)} />
    </nav>
  )
}
