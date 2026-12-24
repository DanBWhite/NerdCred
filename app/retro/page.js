import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import DevicePicker from '@/components/DevicePicker'
import GameArt from '@/components/GameArt'
import Rail from '@/components/Rail'
import { currentUser } from '@/lib/users'
import { DEVICES, myDevices, deviceRecommendations } from '@/lib/retro'
import { chipName, BRANDS } from '@/lib/devices'
import { GamepadIcon, StarIcon, TagIcon } from '@/components/Icons'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Retro Corner · NerdCred' }


const STEAM = id => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`

// A scrolling row of up to 10 game tiles (same tiles as Explore)
function PickRail({ title, subtitle, items, extra }) {
  if (!items?.length) return null
  return (
    <Rail title={title} subtitle={subtitle}>
      {items.map((g, i) => (
        <a className="capsule" key={`${g.name}-${i}`} href={g.href}>
          <GameArt sources={[g.appid && STEAM(g.appid), g.art].filter(Boolean)} alt={g.name} className="capsule-img" />
          {extra?.(g)}
          <div className="capsule-info">
            <div className="capsule-name">{g.name}</div>
            <div className="capsule-meta">{g.label}</div>
          </div>
        </a>
      ))}
    </Rail>
  )
}

export default async function Retro({ searchParams }) {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const sp = await searchParams
  const mine = await myDevices(user.id)
  const pick = mine.find(d => d.key === sp?.device) || mine[0] || null
  const recs = pick ? await deviceRecommendations(user.id, pick.key) : null
  return (
    <MeShell user={user} active="retro" title={<>Retro Corner <span className="beta-tag">Beta</span></>}
      subtitle="Will it run on your handheld? Add your device and find out.">
        {/* Dressed like the welcome page: one line, three tiles, small print */}
        <section className="retro-hero">
          <h2>Will it run on <span>your handheld?</span></h2>
          <ul className="welcome-tiles">
            <li><GamepadIcon size={20} /><span>Add your handheld</span></li>
            <li><StarIcon size={20} /><span>See which of your games run great</span></li>
            <li><TagIcon size={20} /><span>Find new games that work on it</span></li>
          </ul>
          <p className="muted small">Steam Deck ratings from Valve. Android handhelds use player reports from <a href="https://www.emuready.com" target="_blank" rel="noopener noreferrer">EmuReady</a>, pooled across handhelds with the same chip. Beta.</p>
        </section>
        <section className="card">
          <h3>Your devices</h3>
          <DevicePicker devices={[...DEVICES].sort((a, b) => BRANDS.indexOf(a.brand) - BRANDS.indexOf(b.brand)).map(d => ({ key: d.key, name: d.name, brand: d.brand }))} mine={mine.map(d => d.key)} />
        </section>
        {pick && (
          <>
            {mine.length > 1 && (
              <div className="me-tools ach-filters">
                {mine.map(d => <a key={d.key} href={`/retro?device=${d.key}`} className={d.key === pick.key ? 'on' : ''}>{d.name}</a>)}
              </div>
            )}
            {/* Same scrolling row as Trending / Popular, with every game you have that works great */}
            {recs?.have?.length
              ? <PickRail title={`Works great on your ${pick.name}`}
                  subtitle={`${recs.have.length} game${recs.have.length === 1 ? '' : 's'} you have${chipName(pick) ? ` · reports from all ${chipName(pick)} handhelds` : ''}`}
                  items={recs.have} />
              : <section className="card"><h3>Works great on your {pick.name}</h3><p className="muted">None of your games have a great-rated report on the {pick.name} yet.</p></section>}
            {['trending', 'popular', 'critics'].every(k => !recs?.rows?.[k]?.length)
              ? <section className="card"><h3>Recommended for your {pick.name}</h3><p className="muted">No picks yet. Check back soon.</p></section>
              : <>
                <PickRail title={`Trending · works on your ${pick.name}`} subtitle="Climbing Steam's charts right now, games you don't have yet"
                  items={recs.rows.trending} extra={g => <span className="capsule-rank">#{g.trendRank}</span>} />
                <PickRail title={`Popular · works on your ${pick.name}`} subtitle="The most-played and most-rated, games you don't have yet"
                  items={recs.rows.popular} />
                <PickRail title={`Best critic scores · works on your ${pick.name}`} subtitle="Highest critic scores, games you don't have yet"
                  items={recs.rows.critics} extra={g => <span className={`mc capsule-rank ${g.critic >= 75 ? 'good' : g.critic >= 50 ? 'ok' : 'bad'}`}>{g.critic}</span>} />
              </>}
            <p className="muted small">{recs?.source === 'valve' ? 'Steam Deck Verified games, rated by Valve.' : <>PC games rated Perfect or Great on handhelds with the same chip as your device, by players on <a href="https://www.emuready.com" target="_blank" rel="noopener noreferrer">EmuReady</a>.</>}</p>
          </>
        )}
    </MeShell>
  )
}
