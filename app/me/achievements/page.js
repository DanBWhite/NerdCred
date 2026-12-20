import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import GameArt from '@/components/GameArt'
import { currentUser } from '@/lib/users'
import { myAchievements, myGames } from '@/lib/library'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My achievements · NerdCred' }

const pct = p => (p == null ? 'rarity unknown' : `${p < 1 ? p.toFixed(2) : p.toFixed(1)}% of players`)
const day = d => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date unknown')

export default async function Achievements({ searchParams }) {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const sp = (await searchParams) || {}
  const views = (
    <div className="me-tools me-views">
      <a href="/me/achievements" className={sp.view !== 'completed' ? 'on' : ''}>Unlocked</a>
      <a href="/me/achievements?view=completed" className={sp.view === 'completed' ? 'on' : ''}>100% completions</a>
    </div>
  )
  if (sp.view === 'completed') {
    const games = await myGames(user.id, { show: 'completed', sort: 'recent' })
    return (
      <MeShell user={user} title="100% completions"
        subtitle={`${games.length} game${games.length === 1 ? '' : 's'} with every achievement unlocked · +100 cred each`}>
        {views}
        {games.length === 0 ? (
          <p className="empty card">No 100% games yet. Your Games page shows the ones you’re closest to.</p>
        ) : (
          <div className="game-grid">
            {games.map(g => (
              <a className="game-card card complete" key={g.id} href={g.href}>
                <div className="game-art">
                  {g.art ? <GameArt sources={[g.art.header, g.art.capsule]} alt={g.name} className="game-img" />
                         : <div className="art-fallback game-img"><span>{g.name}</span></div>}
                  {g.platinum ? <span className="game-badge plat">🏆 Platinum</span> : <span className="game-badge">★ 100%</span>}
                </div>
                <div className="game-body">
                  <div className="game-name">{g.name}</div>
                  <div className="game-meta">{g.unlocked} / {g.total} achievements</div>
                  {g.cred > 0 && <div className="game-cred">{g.cred.toLocaleString()} cred</div>}
                </div>
              </a>
            ))}
          </div>
        )}
      </MeShell>
    )
  }
  const sort = sp.sort === 'rarest' ? 'rarest' : 'recent'
  const page = Math.max(1, Number(sp.page) || 1)
  const { total, items, pageSize } = await myAchievements(user.id, { sort, page, game: sp.game || null })
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const qs = o => `?${new URLSearchParams({ sort, ...(sp.game ? { game: sp.game } : {}), ...o })}`

  return (
    <MeShell user={user} title="Achievements"
      subtitle={`${total.toLocaleString()} unlocked${sp.game && items[0] ? ` in ${items[0].game}` : ''} · rarer achievements earn more cred`}>
      {views}
      <div className="me-tools">
        <span>Sort:</span>
        <a href={qs({ sort: 'recent', page: 1 })} className={sort === 'recent' ? 'on' : ''}>Most recent</a>
        <a href={qs({ sort: 'rarest', page: 1 })} className={sort === 'rarest' ? 'on' : ''}>Rarest</a>
        {sp.game && <a href="/me/achievements">× All games</a>}
      </div>
      {items.length === 0 ? (
        <p className="empty card">No achievements yet. Connect Steam on your dashboard and sync to see them here.</p>
      ) : (
        <div className="ach-list">
          {items.map((a, i) => (
            <div className="ach card" key={`${a.gameId}-${a.name}-${i}`}>
              {a.icon
                ? <GameArt sources={[a.icon]} alt="" className="ach-icon" />
                : <div className="ach-icon art-fallback" />}
              <div className="ach-main">
                <div className="ach-name">{a.name}</div>
                {a.description && <div className="ach-desc">{a.description}</div>}
                <a className="ach-game" href={a.gameHref}>{a.game}</a>
              </div>
              <div className="ach-side">
                <div className="ach-cred">+{a.cred} cred</div>
                <div className={`ach-pct${a.percent != null && a.percent < 5 ? ' ach-rare' : ''}`}>{pct(a.percent)}</div>
                <div className="ach-date">{day(a.unlockedAt)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className="pager">
          {page > 1 && <a href={qs({ page: page - 1 })}>← Newer</a>}
          <span>Page {page} of {pages}</span>
          {page < pages && <a href={qs({ page: page + 1 })}>More →</a>}
        </div>
      )}
    </MeShell>
  )
}
