import Nav from '@/components/Nav'
import ScoreHero from '@/components/ScoreHero'
import Platforms from '@/components/Platforms'
import FranchiseCreds from '@/components/FranchiseCreds'
import NextUp from '@/components/NextUp'
import Today from '@/components/Today'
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
            <Today t={today} />
            <FranchiseCreds franchises={data.franchises} />
            <NextUp groups={data.recommendations} />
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
