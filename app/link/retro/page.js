import { redirect } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import RetroLinkFlow from '@/components/RetroLinkFlow'
import { currentUser } from '@/lib/users'
import { raConfigured } from '@/lib/retroAchievements'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Connect RetroAchievements · NerdCred' }

export default async function LinkRetro() {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  return (
    <>
      <Nav user={user} canSignIn />
      <main className="me link-psn">
        <a className="back" href="/me/profile#platforms">← Platforms</a>
        <div className="me-head">
          <h1>Connect RetroAchievements</h1>
          <p>RetroAchievements adds achievements to classic games played on emulators. NerdCred reads your public
            RetroAchievements profile through their official API. To show it’s your account, you’ll paste a short code into
            your profile motto for a moment.</p>
        </div>
        {raConfigured()
          ? <RetroLinkFlow />
          : <p className="card empty">RetroAchievements linking isn’t switched on yet. Check back soon!</p>}
      </main>
      <Footer signedIn />
    </>
  )
}
