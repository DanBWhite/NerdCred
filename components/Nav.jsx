import ThemeToggle from './ThemeToggle'
import AccentPicker from './AccentPicker'

export default function Nav({ user, canSignIn }) {
  const initial = (user?.display_name || '?').charAt(0).toUpperCase()
  return (
    <nav className="nav">
      <div className="logo">nerd<b>cred</b></div>
      <div className="nav-links">
        <a href="/" className="on">Dashboard</a>
        <a href="#">Leaderboard</a>
        <a href="#">Library</a>
        <a href="#">Friends</a>
      </div>
      <div className="cats">
        <span className="cat on">Games</span>
        <span className="cat">Books <span className="soon">· soon</span></span>
        <span className="cat">Movies <span className="soon">· soon</span></span>
      </div>
      <input className="search" placeholder="Search games, franchises, friends…" aria-label="Search" />
      <AccentPicker />
      <ThemeToggle />
      {user ? (
        <div className="account">
          <div className="avatar" title={user.email || user.display_name}>{initial}</div>
          <a className="signout" href="/api/auth/logout">Sign out</a>
        </div>
      ) : canSignIn ? (
        <a className="signin" href="/api/auth/login">Sign in</a>
      ) : (
        <div className="avatar" aria-hidden="true" />
      )}
    </nav>
  )
}
