import ThemeToggle from './ThemeToggle'

export default function Nav() {
  return (
    <nav className="nav">
      <div className="logo">nerd<b>cred</b></div>
      <div className="nav-links">
        <a href="#" className="on">Dashboard</a>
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
      <ThemeToggle />
      <div className="avatar" aria-label="Your profile" />
    </nav>
  )
}
