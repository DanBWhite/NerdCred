import { redirect } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import PsnLinkFlow from '@/components/PsnLinkFlow'
import { currentUser } from '@/lib/users'
import { psnConfigured } from '@/lib/psn'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Connect PlayStation · NerdCred' }

export default async function LinkPlayStation() {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  return (
    <>
      <Nav user={user} canSignIn />
      <main className="me link-psn">
        <a className="back" href="/me/profile#platforms">← Platforms</a>
        <div className="me-head">
          <h1>Connect PlayStation <span className="beta big">Beta</span></h1>
          <p>Sony doesn’t offer an official way to share trophies, so — like PSNProfiles and Exophase — NerdCred reads your
            public trophy list. Link with just your PSN name, then verify with a short “About me” code whenever you want your
            trophies to count toward cred and the leaderboards.</p>
        </div>
        {psnConfigured()
          ? <PsnLinkFlow />
          : <p className="card empty">PlayStation linking isn’t switched on yet. Check back soon!</p>}
      </main>
      <Footer signedIn />
    </>
  )
}
