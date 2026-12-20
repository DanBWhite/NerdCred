import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import CredCard from '@/components/CredCard'
import { cardFor } from '@/lib/card'
import { currentUser } from '@/lib/users'
import { authConfigured, siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { code } = await params
  const c = await cardFor({ code }).catch(() => null)
  if (!c) return { title: 'NerdCred' }
  const title = `${c.name} · ${c.cred.toLocaleString()} Nerd Cred`
  const description = `Level ${c.level} ${c.title} · ${c.achievements.toLocaleString()} achievements · ${c.completions} at 100%. Join NerdCred and compare cred.`
  return { title, description, openGraph: { title, description, url: `${siteUrl()}/card/${code}`, siteName: 'NerdCred' } }
}

// Someone's shared cred card, with a button to join and become friends
export default async function CardPage({ params }) {
  const { code } = await params
  const [card, viewer] = await Promise.all([cardFor({ code }), currentUser()])
  if (!card) notFound()
  const own = viewer && viewer.invite_code === code
  return (
    <>
      <Nav user={viewer} canSignIn={authConfigured()} active="explore" />
      <main className="card-page">
        <CredCard card={card} />
        <div className="card-cta">
          {own ? (
            <><p>This is your card. Anyone with the link sees it.</p><a className="btn-ghost" href="/me/card">Customize it</a></>
          ) : (
            <>
              <h2>{viewer ? `Add ${card.name} as a friend` : `Join ${card.name} on NerdCred`}</h2>
              <p>Every achievement, every platform, one score. {viewer ? 'Compare cred on your friends leaderboard.' : 'Sign up free, link Steam or PlayStation, and see how your cred stacks up.'}</p>
              <a className="btn-primary" href={`/invite/${code}`} data-track="card: join">{viewer ? 'Add friend' : 'Sign up and be friends'}</a>
            </>
          )}
        </div>
      </main>
      <Footer signedIn={Boolean(viewer)} />
    </>
  )
}
