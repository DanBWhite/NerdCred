import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import GameArt from '@/components/GameArt'
import { currentUser } from '@/lib/users'
import { myGames, myPlatforms } from '@/lib/library'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My games · NerdCred' }

const SHOWS = [['all', 'All'], ['in-progress', 'In progress'], ['completed', '100%']]
// Platform-only filters: PlayStation platinums; Xbox Mythics (earned at 100%, so they map to "completed")
const EXTRA_SHOWS = { playstation: ['platinum', 'Platinums'], xbox: ['mythic', 'Mythics'] }
const PLATFORM_NAMES = { steam: 'Steam', playstation: 'PlayStation', xbox: 'Xbox', gog: 'GOG', retro: 'RetroAchievements' }
const SORTS = [['progress', 'Closest to 100%'], ['recent', 'Recently played'], ['playtime', 'Most played'], ['name', 'A–Z']]

export default async function Games({ searchParams }) {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const sp = (await searchParams) || {}
  const linked = (await myPlatforms(user.id)).map(p => p.platform)
  const platform = linked.includes(sp.platform) ? sp.platform : null
  const extra = platform && EXTRA_SHOWS[platform]
  const shows = extra ? [...SHOWS, extra] : SHOWS
  const show = shows.some(([id]) => id === sp.show) ? sp.show : 'all'
  const sort = SORTS.some(([id]) => id === sp.sort) ? sp.sort : 'progress'
  const games = await myGames(user.id, { show: show === 'mythic' ? 'completed' : show, sort, platform })
  const qs = o => {
    const q = { show, sort, ...(platform ? { platform } : {}), ...o }
    if (!q.platform) delete q.platform
    return `?${new URLSearchParams(q)}`
  }
  const completed = show === 'completed'
  const special = show === 'platinum' || show === 'mythic'

  return (
    <MeShell user={user} active={completed ? 'completed' : 'games'}
      title={completed ? '100% completions' : show === 'platinum' ? 'Platinums' : show === 'mythic' ? 'Mythics' : 'Games'}
      subtitle={completed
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
        <span className="gap">Sort:</span>
        {SORTS.map(([id, label]) => <a key={id} href={qs({ sort: id })} className={sort === id ? 'on' : ''}>{label}</a>)}
      </div>
      {games.length === 0 ? (
        <p className="empty card">{show === 'platinum'
          ? 'No platinums yet, or your trophy list is still updating. Tap Sync now on Platforms to refresh it.'
          : completed || show === 'mythic'
          ? 'No 100% games yet. Check "In progress" for the ones you’re closest to.'
          : 'No games yet. Connect Steam on your dashboard and sync to see your library.'}</p>
      ) : (
        <div className="game-grid">
          {games.map(g => (
            <a className={`game-card card${g.complete ? ' complete' : ''}`} key={g.id} href={g.href}>
              <div className="game-art">
                {g.art ? <GameArt sources={[g.art.header, g.art.capsule]} alt={g.name} className="game-img" />
                       : <div className="art-fallback game-img"><span>{g.name}</span></div>}
                {g.platinum ? <span className="game-badge plat">🏆 Platinum</span>
                  : g.complete && <span className="game-badge">★ 100%</span>}
              </div>
              <div className="game-body">
                <div className="game-name">{g.name}</div>
                <div className="game-meta">
                  {g.total > 0 ? `${g.unlocked} / ${g.total} achievements` : 'No achievements'}
                  {g.playtimeHours > 0 ? ` · ${g.playtimeHours.toLocaleString()} h` : ''}
                </div>
                {g.total > 0 && <div className="bar thin"><i style={{ width: `${Math.round(g.progress * 100)}%` }} /></div>}
                {g.cred > 0 && <div className="game-cred">{g.cred.toLocaleString()} cred</div>}
              </div>
            </a>
          ))}
        </div>
      )}
    </MeShell>
  )
}
