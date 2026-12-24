import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import DevicePicker from '@/components/DevicePicker'
import GameArt from '@/components/GameArt'
import Rail from '@/components/Rail'
import { currentUser } from '@/lib/users'
import { DEVICES, myDevices, deviceRecommendations } from '@/lib/retro'
import { chipName } from '@/lib/devices'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Retro Corner · NerdCred' }

function Row({ items, empty }) {
  if (!items.length) return <p className="muted">{empty}</p>
  return (
    <div className="game-list">
      {items.map((g, i) => (
        <a key={`${g.name}-${i}`} className="game-row" href={g.href} {...(g.href?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          <div className="gr-art">{g.art || g.appid ? <GameArt sources={[g.art, g.appid && `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.appid}/header.jpg`]} alt="" className="gr-img" /> : null}</div>
          <div className="gr-body">
            <div className="gr-name">{g.name}</div>
            <div className="gr-meta"><span className="dc-pill great">{g.label}</span>{g.system ? ` ${g.system}` : ''}{g.emulator ? ` · ${g.emulator}` : ''}</div>
          </div>
        </a>
      ))}
    </div>
  )
}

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
        <section className="card">
          <h3>How it works</h3>
          <p>Add your handheld, like a Retroid Pocket Nova or a Steam Deck, and we'll tell you whether a game runs on it.
            Every game page then shows an <b>On your devices</b> box, and below you get a list of games that work great on each device:
            the ones you already have, and ones you don't yet.</p>
          <ul className="retro-how">
            <li><b>Steam Deck:</b> Valve's official rating (Verified, Playable, Unsupported).</li>
            <li><b>Android handhelds</b> (Retroid, AYN): reports from players on <a href="https://www.emuready.com" target="_blank" rel="noopener noreferrer">EmuReady</a>, pooled across every handheld with the same graphics chip (a Retroid Pocket Nova also counts reports from the Pocket 6, AYN Thor and Odin 2, which all use the Adreno 740). Recommendations are PC games you can buy (Steam, GOG) and play through apps like GameNative and GameHub, most popular first.</li>
            <li>It's in beta: answers are saved for a day, and new games may not have reports yet.</li>
          </ul>
        </section>
        <section className="card">
          <h3>Your devices</h3>
          <DevicePicker devices={DEVICES.map(d => ({ key: d.key, name: d.name }))} mine={mine.map(d => d.key)} />
        </section>
        {pick && (
          <>
            {mine.length > 1 && (
              <div className="me-tools ach-filters">
                {mine.map(d => <a key={d.key} href={`/retro?device=${d.key}`} className={d.key === pick.key ? 'on' : ''}>{d.name}</a>)}
              </div>
            )}
            <section className="card">
              <h3>Works great on your {pick.name} <span>games you have{chipName(pick) ? ` · reports from all ${chipName(pick)} handhelds` : ''}</span></h3>
              <Row items={recs?.have || []} empty={`None of your games have a great-rated report on the ${pick.name} yet.`} />
            </section>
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
