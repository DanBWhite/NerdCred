import Nav from '@/components/Nav'
import ScoreHero from '@/components/ScoreHero'
import Platforms from '@/components/Platforms'
import FranchiseCreds from '@/components/FranchiseCreds'
import NextUp from '@/components/NextUp'
import Leaderboard from '@/components/Leaderboard'
import Trending from '@/components/Trending'
import Notice from '@/components/Notice'
import Landing from '@/components/Landing'
import { landingData } from '@/lib/landing'
import * as sample from '@/lib/data'
import { currentUser } from '@/lib/users'
import { dashboardFor } from '@/lib/dashboard'
import { authConfigured } from '@/lib/session'

export const dynamic = 'force-dynamic'

const SAMPLE = {
  profile: sample.PROFILE,
  platforms: sample.PLATFORMS.map(p => ({ ...p, linked: true, sample: true })),
  recommendations: sample.RECOMMENDATIONS,
  trending: sample.TRENDING,
  lastSynced: 'Synced 4 min ago',
  leaderboard: sample.LEADERBOARD.friends,
  scopes: sample.LEADERBOARD_SCOPES,
  franchises: sample.FRANCHISES,
}

export default async function Dashboard({ searchParams }) {
  const params = (await searchParams) || {}
  const user = await currentUser()
  let data = SAMPLE
  let loadError = false
  if (user) {
    try {
      data = { ...(await dashboardFor(user)), franchises: [] }
    } catch (err) {
      console.error('[dashboard] failed to load', err)
      loadError = true
    }
  }

  if (!user) {
    return (
      <>
        <Nav user={null} canSignIn={authConfigured()} />
        {Object.keys(params).length > 0 && <Notice user={null} params={params} canSignIn={authConfigured()} hideDefault />}
        <Landing data={await landingData()} canSignIn={authConfigured()} />
        <footer className="footer">
          NerdCred · game art and player counts from Steam
          <div className="footer-small">
            Leaderboards include public Steam profiles. On it and want off?{' '}
            <a href="/api/optout/steam">Remove me</a>
          </div>
        </footer>
      </>
    )
  }

  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} />
      <Notice user={user} params={params} loadError={loadError} canSignIn={authConfigured()} />
      <main className="grid">
        <div className="stack">
          <ScoreHero profile={data.profile} />
          <Platforms platforms={data.platforms} lastSynced={data.lastSynced} signedIn={Boolean(user)} />
          <FranchiseCreds franchises={data.franchises} />
          <NextUp recommendations={data.recommendations} signedIn={Boolean(user)} />
        </div>
        <aside className="stack">
          <Leaderboard
            key={user ? 'live' : 'sample'}
            scopes={data.scopes}
            initialScope={data.scopes[0].id}
            initialRows={data.leaderboard}
          />
          <Trending items={data.trending} />
        </aside>
      </main>
      <footer className="footer">
        {user ? 'NerdCred · your real data' : 'NerdCred · sample data, sign in to see your own'}
        <div className="footer-small">
          Leaderboards include public Steam profiles. On it and want off?{' '}
          <a href="/api/optout/steam">Remove me</a>
        </div>
      </footer>
    </>
  )
}
