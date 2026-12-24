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
            {/* Drop-downs: a short preview of each, "See more" opens the full page */}
            {(() => {
              const picks = data.recommendations.flatMap(g => g.items)
              return (
                <>
                  <MiniSection title="Next up for you" subtitle="Closest to 100% and what to play next" count={picks.length || null} href="/hunt#next-up" track="next up">
                    {picks.length ? <PickRows items={picks.slice(0, 3)} /> : <p className="empty">Link a platform and sync to get picks.</p>}
                  </MiniSection>
                  <MiniSection title="Latest unlocks" href="/me/achievements?view=recent" track="unlocks">
                    {today?.mine?.length ? <UnlockRows items={today.mine.slice(0, 3)} /> : <p className="empty">No unlocks yet.</p>}
                  </MiniSection>
                  <MiniSection title="On sale from your wish list" count={today?.sales?.length || null} href="/deals" track="sales">
                    {today?.sales?.length ? <SaleRows items={today.sales.slice(0, 3)} /> : <p className="empty">Nothing on your wish list is on sale right now.</p>}
                  </MiniSection>
                  <MiniSection title="Franchise creds" subtitle="Finish every game in a series" count={data.franchises.length || null} href="/hunt#franchises" track="franchises">
                    <FranchiseCreds franchises={data.franchises} limit={3} bare />
                  </MiniSection>
                  <MiniSection title="Friends just earned" href="/friends" track="friends">
                    {today?.friends?.length ? <UnlockRows items={today.friends.slice(0, 3)} who /> : <p className="empty">Nothing from friends in the last two weeks.</p>}
                  </MiniSection>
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
