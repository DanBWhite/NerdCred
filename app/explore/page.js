import Nav from '@/components/Nav'
import Landing from '@/components/Landing'
import Footer from '@/components/Footer'
import DiscoverRows from '@/components/DiscoverRows'
import { landingData } from '@/lib/landing'
import { forYou, worldRows } from '@/lib/discover'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Explore · NerdCred' }

// Explore = discovery. Your own score lives on My cred (/); here: picks for you, then what the world is playing.
export default async function Explore() {
  const user = await currentUser()
  const [data, mine, world] = await Promise.all([
    landingData(),
    user ? forYou(user.id).catch(err => { console.error('[explore] for you failed', err); return [] }) : [],
    worldRows(user?.id).catch(err => { console.error('[explore] world rows failed', err); return [] }),
  ])
  const intro = (
    <section className="explore-head">
      <h1>Explore</h1>
      <p>{user
        ? 'Picks from what you play, then what everyone else is into.'
        : <>What the world is playing. <a href={authConfigured() ? '/api/auth/login' : '#'}>Sign in</a> for picks from your own library.</>}</p>
      {user && mine.length > 0 && <h2 className="explore-sec">For you</h2>}
      {user && <DiscoverRows rows={mine} />}
      {user && mine.length === 0 && <p className="muted">Link Steam and play a few games: picks from your favourite series, studios and styles show up here.</p>}
      <h2 className="explore-sec">Around the world</h2>
    </section>
  )
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="explore" />
      <Landing data={data} canSignIn={authConfigured()} signedIn={Boolean(user)} mode="explore"
        intro={intro} extraRows={<DiscoverRows rows={world} />} />
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
