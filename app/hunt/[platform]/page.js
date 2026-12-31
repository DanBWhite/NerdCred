import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import HuntList from '@/components/HuntList'
import { currentUser } from '@/lib/users'
import { authConfigured, siteUrl } from '@/lib/session'
import { huntList, HUNT_PAGES, HUNT_PLATFORMS, HUNT_SORTS, HUNT_DIFFICULTY } from '@/lib/hunt'

export const dynamic = 'force-dynamic'

const YEAR = new Date().getFullYear()

export async function generateMetadata({ params }) {
  const { platform } = await params
  const p = HUNT_PAGES[platform]
  if (!p) return { title: 'Hunters · NerdCred' }
  return {
    title: `Easiest ${p.name} ${p.top} (${YEAR}) · NerdCred`,
    description: `${p.intro} With 100% difficulty scores (1-10), how many players earned it, and your own progress when you sign in.`,
    alternates: { canonical: `/hunt/${platform}` },
  }
}

export default async function HuntPlatform({ params }) {
  const { platform } = await params
  const p = HUNT_PAGES[platform]
  if (!p) notFound()
  const user = await currentUser()
  const games = await huntList({ platform, sort: 'easiest', difficulty: 'any', userId: user?.id || null, limit: 100 }).catch(() => [])
  const ld = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: `Easiest ${p.name} ${p.top}`,
    itemListElement: games.slice(0, 25).map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: `${siteUrl()}${g.href}` })),
  }
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="hunt" />
      <main className="hunt">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
        <nav className="crumbs" aria-label="Breadcrumb"><span><a href="/hunt">Hunters</a><i>›</i></span><b aria-current="page">Easiest {p.name} {p.top}</b></nav>
        <section className="hunt-hero">
          <h1>Easiest {p.name} <span>{p.top}</span></h1>
          <p className="muted">{p.intro} The hexagon is the 100% difficulty from 1 (easy) to 10 (brutal), worked out from how rare each achievement is. The list grows as members sync their libraries.</p>
          <p className="hunt-plat-links">{Object.entries(HUNT_PAGES).filter(([k]) => k !== platform).map(([k, x]) => <a key={k} className="chip" href={`/hunt/${k}`}>{x.name}</a>)}</p>
        </section>
        <section className="card hunt-plats" id="platinums">
          <HuntList initial={games} platform={platform} sort="easiest" difficulty="any" hideDone={false} signedIn={Boolean(user)}
            platforms={HUNT_PLATFORMS} sorts={HUNT_SORTS} difficulties={HUNT_DIFFICULTY} />
        </section>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
