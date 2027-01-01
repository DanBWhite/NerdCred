import Nav from '@/components/Nav'
import ScoreHero from '@/components/ScoreHero'
import Platforms from '@/components/Platforms'
import FranchiseCreds from '@/components/FranchiseCreds'
import MiniSection from '@/components/MiniSection'
import { UnlockRows, SaleRows, PickRows } from '@/components/UnlockRows'
import { todayFor } from '@/lib/today'
import Leaderboard from '@/components/Leaderboard'
import Trending from '@/components/Trending'
import Notice from '@/components/Notice'
import Landing from '@/components/Landing'
import WelcomeHero from '@/components/WelcomeHero'
import AccentSync from '@/components/AccentSync'
import Footer from '@/components/Footer'
import { landingData } from '@/lib/landing'
import { currentUser } from '@/lib/users'
import { dashboardFor } from '@/lib/dashboard'
import { cardFor } from '@/lib/card'
import { authConfigured, siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function Home({ searchParams }) {
  const params = (await searchParams) || {}
  const user = await currentUser()

  if (!user) {
    return (
      <>
        <Nav user={null} canSignIn={authConfigured()} />
        {Object.keys(params).length > 0 && <Notice user={null} params={params} canSignIn={authConfigured()} hideDefault />}
        <WelcomeHero canSignIn={authConfigured()} />
        <Landing data={await landingData()} canSignIn={authConfigured()} hero={false} />
        <Footer signedIn={false} />
      </>
    )
  }

  let data = null
  let card = null
  let today = null
  try {
    ;[data, card] = await Promise.all([dashboardFor(user), cardFor({ userId: user.id }).catch(err => { console.error('[dashboard] card failed', err); return null })])
  } catch (err) {
    console.error('[dashboard] failed to load', err)
  }
  if (data) today = await todayFor(user.id, data.recommendations).catch(err => { console.error('[dashboard] today failed', err); return null })

  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} />
      <AccentSync mainPlatform={data?.mainPlatform || null} />
      <Notice user={user} params={params} loadError={!data} canSignIn={authConfigured()} />
      {data && (
        <main className="grid">
          <div className="stack">
            <ScoreHero profile={data.profile} user={user} card={card} cardUrl={`${siteUrl()}/card/${data.inviteCode}`} />
            <Platforms platforms={data.platforms} lastSynced={data.lastSynced} signedIn />
            {/* Each section shows 4 on desktop (2 across) and 2 on phones; "Show more" opens up to 10 in place, then "See more" goes to the full page */}
            {(() => {
              const picks = data.recommendations.flatMap(g => g.items)
              const split = (list, Rows, extra = {}) => list.length
                ? { first: <Rows items={list.slice(0, 4)} {...extra} />, rest: list.length > 4 ? <Rows items={list.slice(4, 10)} {...extra} /> : null, firstCount: Math.min(list.length, 4) }
                : { first: null, rest: null, firstCount: 0 }
              const franchise = list => <FranchiseCreds franchises={list} bare />
              return (
                <>
                  <MiniSection title="Next up for you" subtitle="Closest to 100% and what to play next" count={picks.length} href="/hunt#next-up" track="next up"
                    {...split(picks, PickRows)} empty="Link a platform and sync to get picks." />
                  <MiniSection title="Latest unlocks" href="/me/achievements?view=recent" track="unlocks"
                    {...split(today?.mine || [], UnlockRows)} empty="No unlocks yet." />
                  <MiniSection title="On sale from your wish list" count={today?.sales?.length} href="/deals" track="sales"
                    {...split(today?.sales || [], SaleRows)} empty="Nothing on your wish list is on sale right now." />
                  <MiniSection title="Franchise creds" subtitle="Finish every game in a series" count={data.franchises.length} href="/hunt#franchises" track="franchises"
                    first={data.franchises.length ? franchise(data.franchises.slice(0, 4)) : null}
                    rest={data.franchises.length > 4 ? franchise(data.franchises.slice(4, 10)) : null}
                    firstCount={Math.min(data.franchises.length, 4)}
                    empty="Finish every game in a series to earn a franchise cred." />
                  <MiniSection title="Friends just earned" href="/friends" track="friends"
                    {...split(today?.friends || [], UnlockRows, { who: true })} empty="Nothing from friends in the last two weeks." />
                </>
              )
            })()}
          </div>
          <aside className="stack">
            <Leaderboard
              scopes={data.scopes}
              initialScope="friends"
              initialRows={data.leaderboard}
              inviteUrl={`${siteUrl()}/invite/${data.inviteCode}`}
              members={data.members}
              membersForGlobal={data.membersForGlobal}
            />
            <Trending items={data.trending} subtitle="You and your friends · last 7 days" />
          </aside>
        </main>
      )}
      <Footer signedIn />
    </>
  )
}
