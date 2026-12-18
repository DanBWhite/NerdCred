import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import GameArt from '@/components/GameArt'
import { currentUser } from '@/lib/users'
import { myGames } from '@/lib/library'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My games · NerdCred' }

const SHOWS = [['all', 'All'], ['in-progress', 'In progress'], ['completed', '100%']]
const SORTS = [['progress', 'Closest to 100%'], ['recent', 'Recently played'], ['playtime', 'Most played'], ['name', 'A–Z']]

export default async function Games({ searchParams }) {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const sp = (await searchParams) || {}
  const show = SHOWS.some(([id]) => id === sp.show) ? sp.show : 'all'
  const sort = SORTS.some(([id]) => id === sp.sort) ? sp.sort : 'progress'
  const games = await myGames(user.id, { show, sort })
  const qs = o => `?${new URLSearchParams({ show, sort, ...o })}`
  const completed = show === 'completed'

  return (
    <MeShell user={user} active={completed ? 'completed' : 'games'} title={completed ? '100% completions' : 'Games'}
      subtitle={completed
        ? `${games.length} game${games.length === 1 ? '' : 's'} with every achievement unlocked · +100 cred each`
        : `${games.length.toLocaleString()} games in your library`}>
      <div className="me-tools">
        <span>Show:</span>
        {SHOWS.map(([id, label]) => <a key={id} href={qs({ show: id })} className={show === id ? 'on' : ''}>{label}</a>)}
        <span className="gap">Sort:</span>
        {SORTS.map(([id, label]) => <a key={id} href={qs({ sort: id })} className={sort === id ? 'on' : ''}>{label}</a>)}
      </div>
      {games.length === 0 ? (
        <p className="empty card">{completed
          ? 'No 100% games yet. Check "In progress" for the ones you’re closest to.'
          : 'No games yet. Connect Steam on your dashboard and sync to see your library.'}</p>
      ) : (
        <div className="game-grid">
          {games.map(g => (
            <a className={`game-card card${g.complete ? ' complete' : ''}`} key={g.id} href={`/me/achievements?game=${g.id}`}>
              <div className="game-art">
                {g.art ? <GameArt sources={[g.art.header, g.art.capsule]} alt={g.name} className="game-img" />
                       : <div className="art-fallback game-img"><span>{g.name}</span></div>}
                {g.complete && <span className="game-badge">★ 100%</span>}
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
