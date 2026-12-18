import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import GameArt from '@/components/GameArt'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { gamePage } from '@/lib/gamepage'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  return { title: 'Game · NerdCred' }
}

export default async function GamePage({ params }) {
  const { platform, id } = await params
  const user = await currentUser()
  const g = await gamePage(platform, decodeURIComponent(id), user?.id)
  if (!g) notFound()
  const p = g.progress

  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active={user ? 'dashboard' : 'explore'} />
      <main className="game-page">
        <a className="back" href="/">← {user ? 'Back to my dashboard' : 'Home'}</a>

        <section className="gp-hero card">
          <div className="gp-art">
            <GameArt sources={[g.art.header, g.art.capsule, g.art.icon].filter(Boolean)} alt={g.name} className="art-img" />
          </div>
          <div className="gp-info">
            <div className="gp-plat">{g.platform === 'playstation' ? 'PlayStation' : 'Steam'}{g.popularRank ? ` · #${g.popularRank} most played on Steam` : ''}</div>
            <h1>{g.name}</h1>
            {g.genres.length > 0 && <div className="gp-genres">{g.genres.slice(0, 5).map(x => <span key={x}>{x}</span>)}</div>}
            {p ? (
              <div className="gp-progress">
                <div className="gp-nums">
                  <div><b>{p.unlocked}/{p.total}</b><span>achievements</span></div>
                  <div><b>{Math.round(p.pct * 100)}%</b><span>complete</span></div>
                  <div><b>{p.earned.toLocaleString()}</b><span>cred earned</span></div>
                  <div><b className="accent">+{p.left.toLocaleString()}</b><span>cred left</span></div>
                </div>
                <div className="bar"><i style={{ width: `${Math.round(p.pct * 100)}%` }} /></div>
              </div>
            ) : (
              <p className="gp-not-owned">{user ? 'Not in your library yet.' : 'Sign in to see your progress.'}</p>
            )}
          </div>
        </section>

        <div className="gp-grid">
          <section className="card gp-buy">
            <h3>Where to buy</h3>
            {g.price && (
              <div className="gp-price">
                {g.price.discount ? <span className="disc big">-{g.price.discount}%</span> : null}
                <div>
                  <div className="gp-now">{g.price.now}</div>
                  {g.price.discount ? <div className="gp-was">Usually <s>{g.price.regular}</s> on Steam</div>
                    : <div className="gp-was">{g.price.free ? 'Free to play on Steam' : 'Regular price on Steam'}</div>}
                </div>
              </div>
            )}
            <ul className="stores">
              {g.stores.map(s => (
                <li key={s.store}>
                  <span className="st-name">{s.store}</span>
                  <span className="st-price">{s.price ? s.price.now : 'Check price'}</span>
                  <a className="st-go" href={s.url} target="_blank" rel="noopener noreferrer sponsored">{s.price ? 'View' : 'Search'} →</a>
                </li>
              ))}
            </ul>
            <p className="muted small">Prices from the Steam store (US). Deals from more stores are coming soon.</p>
          </section>

          {p && (
            <section className="card gp-left">
              <h3>Easiest achievements left <span>Most players have these</span></h3>
              {g.remaining.length === 0 ? <p className="empty">You’ve got them all. 🏆</p> : (
                <ul className="ach-left">
                  {g.remaining.map(a => (
                    <li key={a.name}>
                      <div><b>{a.name}</b>{a.description && <span>{a.description}</span>}</div>
                      <div className="al-meta">{a.percent != null && <em>{a.percent.toFixed(1)}%</em>}<b>+{a.cred}</b></div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
