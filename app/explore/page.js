import Nav from '@/components/Nav'
import Landing from '@/components/Landing'
import Footer from '@/components/Footer'
import CredSummary from '@/components/CredSummary'
import AccentSync from '@/components/AccentSync'
import { landingData } from '@/lib/landing'
import { currentUser } from '@/lib/users'
import { dashboardFor } from '@/lib/dashboard'
import { authConfigured, siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Explore · NerdCred' }

// The public home page, reachable when signed in too - with your own cred summary on top.
export default async function Explore() {
  const user = await currentUser()
  const [data, mine] = await Promise.all([
    landingData(),
    user ? dashboardFor(user).catch(err => { console.error('[explore] summary failed', err); return null }) : null,
  ])
  const top = mine?.platforms.find(p => p.id === mine.mainPlatform)?.name
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="explore" />
      {mine && <AccentSync mainPlatform={mine.mainPlatform} />}
      <Landing
        data={data}
        canSignIn={authConfigured()}
        signedIn={Boolean(user)}
        summary={mine && (
          <CredSummary name={user.display_name} user={user} profile={mine.profile} topPlatform={top}
            inviteUrl={`${siteUrl()}/invite/${mine.inviteCode}`} />
        )}
      />
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
