import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import GameRow from '@/components/GameRow'
import GameArt from '@/components/GameArt'
import { currentUser } from '@/lib/users'
import { myAchievements, myGames, myPlatforms, achievementSummary } from '@/lib/library'
import AchSummary from '@/components/AchSummary'
import AchGameList from '@/components/AchGameList'
import FilterSelects from '@/components/FilterSelects'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My achievements · NerdCred' }

const PLATFORM_NAMES = { steam: 'Steam', playstation: 'PlayStation', xbox: 'Xbox', gog: 'GOG', retro: 'RetroAchievements' }
const pct = p => (p == null ? 'rarity unknown' : `${p < 1 ? p.toFixed(2) : p.toFixed(1)}% of players`)
const day = d => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date unknown')

export default async function Achievements({ searchParams }) {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const sp = (await searchParams) || {}
  const linked = (await myPlatforms(user.id)).map(p => p.platform)
  const platform = linked.includes(sp.platform) ? sp.platform : null
  const withPlatform = (href, id = platform) => id ? `${href}${href.includes('?') ? '&' : '?'}platform=${id}` : href
  // Views: by game (default), recent unlocks (the old flat list; also used for ?game=), 100% completions
  const view = sp.view === 'completed' ? 'completed' : (sp.view === 'recent' || sp.game) ? 'recent' : null
  const summary = await achievementSummary(user.id, platform)
  const views = (
    <>
      <AchSummary s={summary} platformName={platform ? PLATFORM_NAMES[platform] : null} />
      <nav className="ach-views" aria-label="Achievement views">
        <span className="ach-views-label">View</span>
        <div className="ach-views-btns">
          <a href={withPlatform('/me/achievements')} className={!view ? 'on' : ''}>By game</a>
          <a href={withPlatform('/me/achievements?view=recent')} className={view === 'recent' ? 'on' : ''}>Recent unlocks</a>
          <a href={withPlatform('/me/achievements?view=completed')} className={view === 'completed' ? 'on' : ''}>100% completions</a>
        </div>
      </nav>
    </>
  )
  // Source and Sort drop-downs, the same row on every view
  const sourceField = linked.length > 1
    ? [{ name: 'platform', label: 'Source', value: platform || '', options: [['', 'All'], ...linked.map(id => [id, PLATFORM_NAMES[id] || id])] }]
    : []
  const filters = (sorts, sortValue, extraKeep = {}) => (
    <div className="me-tools ach-filters">
      <FilterSelects fields={[...sourceField, { name: 'sort', label: 'Sort', value: sortValue, options: sorts }]}
        keep={{ view, ...(sourceField.length ? {} : { platform }), ...extraKeep }} />
    </div>
  )
  if (!view) {
    const SORTS = [['progress', 'Closest to 100%'], ['recent', 'Recently played'], ['unlocked', 'Most unlocked'], ['name', 'A–Z']]
    const sortBy = SORTS.some(([id]) => id === sp.sort) ? sp.sort : 'progress'
    const all = await myGames(user.id, { sort: sortBy === 'unlocked' ? 'playtime' : sortBy, platform })
    // The hunt: games with achievements, unfinished first (finished ones at the end unless sorting A-Z / recent)
    let games = all.filter(g => g.total > 0)
    if (sortBy === 'unlocked') games.sort((a, b) => b.unlocked - a.unlocked)
    if (sortBy === 'progress') games = [...games.filter(g => !g.complete), ...games.filter(g => g.complete)]
    return (
      <MeShell user={user} active="achievements" title="Achievements"
        subtitle={`${summary.achievements.toLocaleString()} unlocked across ${games.length.toLocaleString()} games · tap a game to see what’s left`}>
        {views}
        {filters(SORTS, sortBy)}
        {games.length === 0
          ? <p className="empty card">No achievements yet. Link Steam or PlayStation on your Profile and sync to see them here.</p>
          : <AchGameList games={games} />}
      </MeShell>
    )
  }
  if (view === 'completed') {
    const CSORTS = [['recent', 'Recently completed'], ['name', 'A–Z']]
    const csort = CSORTS.some(([id]) => id === sp.sort) ? sp.sort : 'recent'
    const games = await myGames(user.id, { show: 'completed', sort: csort, platform })
    return (
      <MeShell user={user} active="achievements" title="100% completions"
        subtitle={`${games.length} game${games.length === 1 ? '' : 's'} with every achievement unlocked · +100 cred each`}>
        {views}
        {filters(CSORTS, csort)}
        {games.length === 0 ? (
          <p className="empty card">No 100% games yet. Your Games page shows the ones you’re closest to.</p>
        ) : (
          <div className="game-list">
            {games.map(g => <GameRow key={g.id} g={g} />)}
          </div>
        )}
      </MeShell>
    )
  }
  const sort = sp.sort === 'rarest' ? 'rarest' : 'recent'
  const page = Math.max(1, Number(sp.page) || 1)
  const { total, items, pageSize } = await myAchievements(user.id, { sort, page, game: sp.game || null, platform })
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const qs = o => `?${new URLSearchParams({ sort, ...(sp.game ? { game: sp.game } : {}), ...(platform ? { platform } : {}), ...o })}`

  return (
    <MeShell user={user} active="achievements" title="Achievements"
      subtitle={`${total.toLocaleString()} unlocked${sp.game && items[0] ? ` in ${items[0].game}` : platform ? ` on ${PLATFORM_NAMES[platform]}` : ''} · rarer achievements earn more cred`}>
      {views}
      {filters([['recent', 'Most recent'], ['rarest', 'Rarest']], sort, sp.game ? { game: sp.game } : {})}
      {sp.game && <div className="me-tools ach-filters"><a href={withPlatform('/me/achievements?view=recent')}>× All games</a></div>}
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
