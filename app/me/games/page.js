import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import GameRow from '@/components/GameRow'
import SortSelect from '@/components/SortSelect'
import GameArt from '@/components/GameArt'
import { currentUser } from '@/lib/users'
import { myGames, myPlatforms } from '@/lib/library'
import { seriesGames, titleCase } from '@/lib/series'
import { seriesName } from '@/lib/recommend'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My games · NerdCred' }

const SHOWS = [['all', 'All'], ['in-progress', 'In progress'], ['completed', '100%']]
// Platform-only filters: PlayStation platinums; Xbox Mythics (earned at 100%, so they map to "completed")
const EXTRA_SHOWS = { playstation: ['platinum', 'Platinums'], xbox: ['mythic', 'Mythics'] }
const PLATFORM_NAMES = { steam: 'Steam', playstation: 'PlayStation', xbox: 'Xbox', gog: 'GOG', retro: 'RetroAchievements' }
const SORTS = [['recent', 'Recently played'], ['playtime', 'Most played'], ['progress', 'Closest to 100%'], ['name', 'A–Z']]

export default async function Games({ searchParams }) {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const sp = (await searchParams) || {}
  const linked = (await myPlatforms(user.id)).map(p => p.platform)
  const platform = linked.includes(sp.platform) ? sp.platform : null
  const extra = platform && EXTRA_SHOWS[platform]
  const shows = extra ? [...SHOWS, extra] : SHOWS
  const show = shows.some(([id]) => id === sp.show) ? sp.show : 'all'
  const sort = SORTS.some(([id]) => id === sp.sort) ? sp.sort : 'recent'
  const series = typeof sp.series === 'string' && sp.series.length >= 3 ? sp.series.toLowerCase().slice(0, 60) : null
  const games = await myGames(user.id, { show: show === 'mythic' ? 'completed' : show, sort, platform, series })
  // Franchise view: the rest of the series you don't own, with today's Steam price and where else to find it
  const more = series
    ? await seriesGames(series, games.filter(g => g.platform === 'steam').map(g => g.externalId), games.map(g => g.name))
        .catch(err => { console.error('[series]', err.message); return [] })
    : []
  const qs = o => {
    const q = { show, sort, ...(platform ? { platform } : {}), ...(series ? { series } : {}), ...o }
    for (const k of ['platform', 'series']) if (!q[k]) delete q[k]
    return `?${new URLSearchParams(q)}`
  }
  const completed = show === 'completed'
  const special = show === 'platinum' || show === 'mythic'

  return (
    <MeShell user={user}
      title={series ? seriesName(series, games) : completed ? '100% completions' : show === 'platinum' ? 'Platinums' : show === 'mythic' ? 'Mythics' : 'Games'}
      subtitle={series
        ? `${games.filter(g => g.complete).length} of ${games.length} finished · franchise cred · ${more.length} more to find`
        : completed
        ? `${games.length} game${games.length === 1 ? '' : 's'} with every achievement unlocked · +100 cred each`
        : special
          ? `${games.length} game${games.length === 1 ? '' : 's'} with the ${show === 'platinum' ? 'platinum trophy' : 'Mythic earned'}`
          : `${games.length.toLocaleString()} games${platform ? ` on ${PLATFORM_NAMES[platform] || platform}` : ' in your library'}`}>
      {linked.length > 1 && (
        <div className="me-tools">
          <span>Platform:</span>
          <a href={qs({ platform: '', show: show === 'platinum' || show === 'mythic' ? 'all' : show })} className={!platform ? 'on' : ''}>All</a>
          {linked.map(id => (
            <a key={id} href={qs({ platform: id, show: (show === 'platinum' || show === 'mythic') ? 'all' : show })}
              className={platform === id ? 'on' : ''}>{PLATFORM_NAMES[id] || id}</a>
          ))}
        </div>
      )}
      <div className="me-tools">
        <span>Show:</span>
        {shows.map(([id, label]) => <a key={id} href={qs({ show: id })} className={show === id ? 'on' : ''}>{label}</a>)}
        <SortSelect value={sort} options={platform === 'playstation' ? SORTS.map(([id, l]) => [id, id === 'playtime' ? 'Most trophies earned' : l]) : SORTS} keep={{ show, platform, series }} />
      </div>
      {games.length === 0 ? (
        <p className="empty card">{show === 'platinum'
          ? 'No platinums yet, or your trophy list is still updating. Tap Sync now on Platforms to refresh it.'
          : completed || show === 'mythic'
          ? 'No 100% games yet. Check "In progress" for the ones you’re closest to.'
          : 'No games yet. Connect Steam on your dashboard and sync to see your library.'}</p>
      ) : (
        <div className="game-list">
            {games.map(g => <GameRow key={g.id} g={g} />)}
          </div>
      )}
      {series && more.length > 0 && (
        <section className="series-more">
          <h2>More {seriesName(series, games)} games</h2>
          <p className="muted">Not in your library yet · every platform, with today’s Steam price where it’s on Steam</p>
          <div className="game-list">
            {more.map(m => (
              <div className="game-row series-item" key={m.appid}>
                <a className="gr-art" href={m.href}><GameArt sources={[m.art.capsule, m.art.header]} alt="" className="gr-img" want="portrait" /></a>
                <div className="gr-body">
                  <a className="gr-name" href={m.href}>{m.name}</a>
                  <div className="gr-mid">
                    {m.price ? (
                      <span className="si-price">
                        {m.price.discount > 0 && <span className="disc">-{m.price.discount}%</span>}
                        {m.price.was && <s>{m.price.was}</s>}<b>{m.price.text}</b>
                      </span>
                    ) : <span className="gr-meta">{m.platforms?.length ? m.platforms.slice(0, 4).join(' · ') : 'Price not listed'}</span>}
                    {m.steamUrl && <a className="si-buy" href={m.steamUrl} target="_blank" rel="noopener" data-track="series steam">Steam ↗</a>}
                  </div>
                  <div className="gr-meta si-where">Also look on: {m.elsewhere.map((e, i) => (
                    <span key={e.id}>{i > 0 && ' · '}<a href={e.href} target="_blank" rel="noopener" data-track={`series ${e.id}`}>{e.label}</a></span>
                  ))}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </MeShell>
  )
}
