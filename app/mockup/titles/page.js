import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import TitlesMockup from '@/components/TitlesMockup'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Titles (mockup) · NerdCred', robots: { index: false } }

export default async function TitlesMockupPage() {
  const user = await currentUser()
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} />
      <main className="me">
        <div className="me-head"><h1>Titles</h1><p>Earn titles from your levels, genres, series, games and rare unlocks, then wear one on your profile.</p></div>
        <TitlesMockup />
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
