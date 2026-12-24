import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import GameArt from '@/components/GameArt'
import FilterSelects from '@/components/FilterSelects'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import NextUp from '@/components/NextUp'
import FranchiseCreds from '@/components/FranchiseCreds'
import { huntList, HUNT_PLATFORMS, HUNT_SORTS } from '@/lib/hunt'
import { recommendationsFor } from '@/lib/recommend'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Hunters · NerdCred', description: 'Find your next easy platinum: games ranked by how many players earned the top trophy, by platform.' }

// Hunt Finder: a plain list (not a grid) of games by how many players earned the platinum / finished them
export default async function HuntFinder({ searchParams }) {
  const sp = await searchParams
  const platform = HUNT_PLATFORMS.some(([id]) => id === sp?.platform) ? sp.platform : 'all'
  const sort = HUNT_SORTS.some(([id]) => id === sp?.sort) ? sp.sort : 'easiest'
  const user = await currentUser()
  const hideDone = Boolean(user) && sp?.hide === 'done'
  const [games, recs] = await Promise.all([
    huntList({ platform, sort, userId: user?.id || null, hideDone }).catch(err => { console.error('[hunt] list failed', err); return [] }),
    user ? recommendationsFor(user.id).catch(err => { console.error('[hunt] picks failed', err); return null }) : null,
  ])
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="hunt" />
      <main className="hunt">
        <section className="explore-head">
          <h1>Hunters</h1>
          <p>{user ? 'What to chase next: your closest games, your series, and the easiest platinums out there.' : 'Find your next easy platinum.'}</p>
        </section>
        {recs && <NextUp groups={recs.groups} id="next-up" />}
        {recs && <FranchiseCreds franchises={recs.franchises} id="franchises" />}
        <h2 className="explore-sec" id="platinums">Easy platinums <small>ranked by how many players earned the top trophy · on Steam, the rarest achievement (about how many finished it)</small></h2>
        <div className="me-tools ach-filters">
          <FilterSelects fields={[
            { name: 'platform', label: 'Platform', value: platform, options: HUNT_PLATFORMS },
            { name: 'sort', label: 'Sort', value: sort, options: HUNT_SORTS },
            ...(user ? [{ name: 'hide', label: 'Show', value: hideDone ? 'done' : '', options: [['', 'All games'], ['done', 'Hide ones I finished']] }] : []),
          ]} keep={{}} />
        </div>
        {games.length === 0
          ? <p className="empty card">No games here yet. The list grows as members sync their libraries.</p>
          : (
            <ol className="hunt-list">
              {games.map((g, i) => (
                <li key={g.id}>
                  <a className={`game-row${g.mine?.done ? ' complete' : ''}`} href={g.href}>
                    <span className="hunt-rank">{i + 1}</span>
                    <div className="gr-art">{g.art ? <GameArt sources={[g.art.capsule, g.art.header]} alt="" className="gr-img" /> : <div className="art-fallback gr-img" />}</div>
                    <div className="gr-body">
                      <div className="gr-name">{g.name}</div>
                      <div className="gr-meta">{g.tags.map(t => <span key={t} className="hunt-tag">{t}</span>)}
                        {g.mine ? <span className="hunt-mine">{g.mine.done ? 'You finished it' : `You: ${g.mine.progress}%`}</span> : null}</div>
                    </div>
                    <div className="hunt-pct"><b>{g.pct}%</b><span>{g.platform === 'steam' ? 'finished' : 'got the platinum'}</span></div>
                  </a>
                </li>
              ))}
            </ol>
          )}
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
