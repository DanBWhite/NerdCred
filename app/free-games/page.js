import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { listFreeGames, byStore } from '@/lib/freeGames'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Free Games This Week: Epic, Steam, GOG, Prime Gaming · NerdCred',
  description: 'Games you can claim free and keep right now on the Epic Games Store, Steam, GOG, Prime Gaming, Humble and more, with when each offer ends.',
  alternates: { canonical: '/free-games' },
}

const TZ = 'America/New_York'
function endsText(d) {
  if (!d) return 'No end date given'
  const end = new Date(d), ms = end - Date.now()
  const date = end.toLocaleString('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  const day = x => x.toLocaleDateString('en-CA', { timeZone: TZ })   // calendar day in Eastern time
  const time = end.toLocaleString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
  if (day(end) === day(new Date())) return `Ends today, ${time} ET`
  if (day(end) === day(new Date(Date.now() + 86400_000))) return `Ends tomorrow, ${time} ET`
  const days = Math.ceil(ms / 86400_000)
  return `Ends ${date} ET · ${days} day${days === 1 ? '' : 's'} left`
}

// Free-to-keep games right now, from the menu only (not on the dashboard)
export default async function FreeGames() {
  const [user, games] = await Promise.all([currentUser(), listFreeGames().catch(() => [])])
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="free" />
      <main className="free-games">
        <section className="retro-hero">
          <h1>Free games <span>to keep</span></h1>
          <p className="muted">Claim these while they're free and they stay in your library. Grouped by store, biggest saving first.</p>
        </section>
        {games.length ? byStore(games).map(({ store, games: list }) => (
          <section key={store} className="free-store-group" aria-label={store}>
            <h2 className="free-store-head">{store}<i>{list.length}</i></h2>
          <ul className="free-grid">
            {list.map(g => (
              <li key={g.id} className="free-card">
                {g.image && <img src={g.image} alt="" loading="lazy" className="free-img" />}
                <div className="free-body">
                  <span className="free-store">{g.store}{g.store === 'Prime Gaming' ? ' · with Prime' : ''}</span>
                  <b className="free-title">{g.title}</b>
                  <span className="free-meta">{g.worth ? <><s>{g.worth}</s> · </> : null}<em>Free</em></span>
                  <span className={`free-ends${g.endsAt && new Date(g.endsAt) - Date.now() < 86400_000 ? ' soon' : ''}`}>{endsText(g.endsAt)}</span>
                  <a className="btn-primary free-claim" href={g.url} target="_blank" rel="noopener noreferrer nofollow" data-track={`free: ${g.store}`}>Claim on {g.store}</a>
                </div>
              </li>
            ))}
          </ul>
          </section>
        )) : <p className="empty">No free games right now. Check back soon: Epic usually adds one every Thursday.</p>}
        <p className="muted small free-credit">Free games data from <a href="https://www.gamerpower.com" target="_blank" rel="noopener noreferrer">GamerPower.com</a>. Offers are set by each store and can end early.</p>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
