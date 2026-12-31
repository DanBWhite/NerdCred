import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import HuntList from '@/components/HuntList'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import NextUp from '@/components/NextUp'
import FranchiseCreds from '@/components/FranchiseCreds'
import { huntList, isDevicePick, HUNT_PLATFORMS, HUNT_SORTS, HUNT_DIFFICULTY } from '@/lib/hunt'
import { myDevices } from '@/lib/retro'
import { recommendationsFor } from '@/lib/recommend'
import { StarIcon, TrophyIcon, LibraryIcon } from '@/components/Icons'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Easiest Platinums & 100% Games to Hunt · NerdCred',
  description: 'Find your next easy platinum: PlayStation, Steam and Xbox games ranked by how many players earned the platinum or finished them, with 100% difficulty scores.',
  alternates: { canonical: '/hunt' },
}

// Hunt Finder: a plain list (not a grid) of games by how many players earned the platinum / finished them
export default async function HuntFinder({ searchParams }) {
  const sp = await searchParams
  const platform = HUNT_PLATFORMS.some(([id]) => id === sp?.platform) || isDevicePick(sp?.platform) ? sp.platform : 'all'
  const sort = HUNT_SORTS.some(([id]) => id === sp?.sort) ? sp.sort : 'easiest'
  const difficulty = HUNT_DIFFICULTY.some(([id]) => id === sp?.difficulty) ? sp.difficulty : 'easy'
  const user = await currentUser()
  const hideDone = Boolean(user) && sp?.hide === 'done'
  // Your Retro Corner handhelds go under a divider in the Platform drop-down (no divider if you have none)
  const devices = user ? (await myDevices(user.id).catch(() => [])).map(d => [`device:${d.key}`, d.name]) : []
  const [games, recs] = await Promise.all([
    huntList({ platform, sort, difficulty, userId: user?.id || null, hideDone }).catch(err => { console.error('[hunt] list failed', err); return [] }),
    user ? recommendationsFor(user.id).catch(err => { console.error('[hunt] picks failed', err); return null }) : null,
  ])
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="hunt" />
      <main className="hunt">
        {/* Welcome-style intro: one line and three tiles that jump to each part */}
        <section className="hunt-hero">
          <h1>Hunters: What to <span>chase next</span></h1>
          <ul className="welcome-tiles">
            <li><a href={user ? '#next-up' : '/api/auth/login'}><StarIcon size={20} /><span>{user ? 'Your closest games' : 'Your closest games (sign in)'}</span></a></li>
            <li><a href={user ? '#franchises' : '/api/auth/login'}><LibraryIcon size={20} /><span>{user ? 'Your series' : 'Your series (sign in)'}</span></a></li>
            <li><a href="#platinums"><TrophyIcon size={20} /><span>Platinums to chase</span></a></li>
          </ul>
        </section>
        {recs && <NextUp groups={recs.groups} id="next-up" />}
        {recs && <FranchiseCreds franchises={recs.franchises} id="franchises" rail />}
        <section className="card hunt-plats" id="platinums">
          <div className="hunt-plats-head">
            <h3>Platinums to chase</h3>
            <p>Easy ones first: pick a difficulty (the 1-10 hexagon from game pages), then sort by most earned or most popular. On Steam the top trophy is the rarest achievement.</p>
            <p className="hunt-plat-links">Easiest by platform: <a href="/hunt/ps5">PS5</a> · <a href="/hunt/ps4">PS4</a> · <a href="/hunt/ps3">PS3</a> · <a href="/hunt/vita">Vita</a> · <a href="/hunt/steam">Steam</a> · <a href="/hunt/xbox">Xbox</a></p>
          </div>
          {/* Filters reload only this list, not the page */}
          <HuntList initial={games} platform={platform} sort={sort} difficulty={difficulty} hideDone={hideDone} signedIn={Boolean(user)}
            platforms={HUNT_PLATFORMS} devices={devices} sorts={HUNT_SORTS} difficulties={HUNT_DIFFICULTY} />
        </section>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
