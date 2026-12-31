import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import PickRail from '@/components/PickRail'
import SystemTiers from '@/components/SystemTiers'
import { currentUser } from '@/lib/users'
import { authConfigured, siteUrl } from '@/lib/session'
import { deviceByKey, chipName } from '@/lib/devices'
import { deviceRecommendations } from '@/lib/retro'
import { mcTone } from '@/lib/format'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { device } = await params
  const d = deviceByKey(device)
  if (!d) return { title: 'Handheld · NerdCred' }
  const deck = d.kind === 'deck'
  return {
    title: `Best Games for ${d.name}: What Runs Great${deck ? ' (Verified)' : ' (PC & Retro)'} · NerdCred`,
    description: deck
      ? `Steam Deck Verified games worth playing, classic systems the ${d.name} emulates well, and retro games with RetroAchievements.`
      : `What runs great on the ${d.name}${chipName(d) ? ` (${chipName(d)})` : ''}: PC games players rate great, which classic systems it emulates well (GBA, N64, PS2…), and retro games with RetroAchievements.`,
    alternates: { canonical: `/handhelds/${d.key}` },
  }
}

// Public page per handheld: the same picks as Retro Corner, without anything personal
export default async function Handheld({ params }) {
  const { device } = await params
  const d = deviceByKey(device)
  if (!d) notFound()
  const [user, recs] = await Promise.all([currentUser(), deviceRecommendations(null, d.key).catch(() => null)])
  const great = (recs?.systems || []).filter(s => s.support === 'great').map(s => s.console)
  const should = (recs?.systems || []).filter(s => s.support === 'should').map(s => s.console)
  const ld = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'NerdCred', item: `${siteUrl()}/` },
      { '@type': 'ListItem', position: 2, name: 'Handhelds', item: `${siteUrl()}/handhelds` },
      { '@type': 'ListItem', position: 3, name: d.name, item: `${siteUrl()}/handhelds/${d.key}` },
    ],
  }
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="explore" />
      <main className="handheld-page">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
        <nav className="crumbs" aria-label="Breadcrumb"><span><a href="/handhelds">Handhelds</a><i>›</i></span><b aria-current="page">{d.name}</b></nav>
        <section className="retro-hero">
          <h1>What runs great on the <span>{d.name}</span>?</h1>
          <p>
            {d.kind === 'deck'
              ? `Games Valve rates Verified for the ${d.name}, plus the classic systems it emulates well.`
              : `The ${d.name}${chipName(d) ? ` uses the ${chipName(d)} chip` : ''}. Below: PC games players rate Perfect or Great on handhelds with the same chip, and the classic systems it emulates well.`}
            {great.length > 0 && ` Every ${great.slice(0, 4).join(', ')}${great.length > 4 ? ' and more' : ''} game should play well`}
            {should.length > 0 && `; ${should.join(', ')} usually run, game by game`}{great.length > 0 && '.'}
          </p>
        </section>
        <SystemTiers systems={recs?.systems} title={`Classic systems on the ${d.name}`} />
        <PickRail title={`Popular games that work on the ${d.name}`} subtitle="The most-played and most-rated" items={recs?.rows?.popular} />
        <PickRail title={`Trending · works on the ${d.name}`} subtitle="Climbing Steam's charts right now" items={recs?.rows?.trending}
          extra={g => <span className="capsule-rank">#{g.trendRank}</span>} />
        <PickRail title={`Best critic scores · works on the ${d.name}`} subtitle="Highest critic scores" items={recs?.rows?.critics}
          extra={g => <span className={`mc capsule-rank ${mcTone(g.critic)}`}>{g.critic}</span>} />
        <PickRail title={`Earn RetroAchievements on the ${d.name}`} subtitle="Classics that run great on it and have an achievement set"
          items={recs?.rows?.retro} extra={g => <span className="capsule-rank">{g.achievements} 🏆</span>} />
        <section className="card handheld-cta">
          <h3>Own a {d.name}?</h3>
          <p>Add it in Retro Corner to see which of <b>your</b> games run great on it, and track every achievement you earn.</p>
          <a className="btn-primary" href={user ? `/retro?device=${d.key}` : '/api/auth/login'}>{user ? 'Open Retro Corner' : 'Sign in free'}</a>
        </section>
        <p className="muted small">{d.kind === 'deck' ? 'Steam Deck ratings from Valve.' : <>PC ratings from players on <a href="https://www.emuready.com" target="_blank" rel="noopener noreferrer">EmuReady</a>, pooled across handhelds with the same chip.</>} <a href="/handhelds">Other handhelds →</a></p>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
