import Nav from '@/components/Nav'
import Landing from '@/components/Landing'
import Footer from '@/components/Footer'
import { Suspense } from 'react'
import DiscoverRows from '@/components/DiscoverRows'
import ForYouRows, { ForYouSkeleton } from '@/components/ForYouRows'
import { landingData } from '@/lib/landing'
import { worldRows } from '@/lib/discover'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { TrophyIcon } from '@/components/Icons'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Explore Games: Trending, Rare Achievements & Top Hunters · NerdCred',
  description: 'Trending games, the rarest achievements people are chasing, and top hunters across Steam, PlayStation, Xbox and RetroAchievements.',
  alternates: { canonical: '/explore' },
}

// Explore = discovery. Your own score lives on My cred (/); here: picks for you, then what the world is playing.
export default async function Explore() {
  const user = await currentUser()
  // Your own picks stream in after the page shows (Suspense); the shared rows are cached and quick
  const [data, world] = await Promise.all([
    landingData(),
    worldRows(user?.id).catch(err => { console.error('[explore] world rows failed', err); return [] }),
  ])
  const intro = (
    <section className="explore-head">
      <h1>Explore</h1>
      <p>{user
        ? 'Picks from what you play, then what everyone else is into.'
        : <>What the world is playing. <a href={authConfigured() ? '/api/auth/login' : '#'}>Sign in</a> for picks from your own library.</>}</p>
      <a className="hunt-banner" href="/hunt" data-track="explore: hunt finder">
        <TrophyIcon size={20} aria-hidden="true" />
        <span><b>Hunters:</b> Find your next platinum</span>
        <span className="hunt-banner-go" aria-hidden="true">→</span>
      </a>
      {user && <h2 className="explore-sec">For you</h2>}
      {user && <Suspense fallback={<ForYouSkeleton />}><ForYouRows userId={user.id} /></Suspense>}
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
