import Nav from './Nav'
import Footer from './Footer'

const TABS = [
  { id: 'profile', label: 'Profile', href: '/me/profile' },
  { id: 'achievements', label: 'Achievements', href: '/me/achievements' },
  { id: 'games', label: 'Games', href: '/me/games' },
  { id: 'completed', label: '100% completions', href: '/me/games?show=completed' },
  { id: 'platforms', label: 'Platforms', href: '/me/platforms' },
  { id: 'wishlist', label: '♡ Wish list', href: '/me/wishlist' },
]

export default function MeShell({ user, active, title, subtitle, children }) {
  return (
    <>
      <Nav user={user} canSignIn active="library" />
      <main className="me">
        <a className="back" href="/">← Dashboard</a>
        <div className="me-head">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <nav className="me-tabs">
          {TABS.map(t => <a key={t.id} href={t.href} className={active === t.id ? 'on' : ''}>{t.label}</a>)}
        </nav>
        {children}
      </main>
      <Footer signedIn />
    </>
  )
}
