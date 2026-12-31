import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import { TrophyIcon } from '@/components/Icons'
import GameArt from '@/components/GameArt'
import { currentUser } from '@/lib/users'
import { myAchievements, myGames, myPlatforms, achievementSummary } from '@/lib/library'
import AchSummary from '@/components/AchSummary'
import AchGameList from '@/components/AchGameList'
import FilterSelects from '@/components/FilterSelects'
import PlatformPicker from '@/components/PlatformPicker'
import { pctText } from '@/lib/format'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My achievements · NerdCred' }

const PLATFORM_NAMES = { steam: 'Steam', playstation: 'PlayStation', xbox: 'Xbox', gog: 'GOG', retro: 'RetroAchievements' }
const pct = p => (p == null ? 'rarity unknown' : `${pctText(p)}% of players`)
const day = d => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date unknown')

export default async function Achievements({ searchParams }) {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const sp = (await searchParams) || {}
  const linked = (await myPlatforms(user.id)).map(p => p.platform)
  const platform = linked.includes(sp.platform) ? sp.platform : null
  const withPlatform = (href, id = platform) => id ? `${href}${href.includes('?') ? '&' : '?'}platform=${id}` : href
  // The games view is the page; the flat list of unlocks stays for links into one game (?game=) and old ?view=recent links
  const view = sp.view === 'completed' ? 'completed' : (sp.view === 'recent' || sp.game) ? 'recent' : null
  const summary = await achievementSummary(user.id, platform)
  const views = (
    <>
      <AchSummary s={summary} platformName={platform ? PLATFORM_NAMES[platform] : null} />
      <a className="hunt-card" href="/hunt" data-track="achievements: hunt finder">
        <span className="hunt-card-icon" aria-hidden="true"><TrophyIcon size={26} /></span>
        <span className="hunt-card-text">
          <b>Find your next easy platinum</b>
          <span>Hunters ranks games by how many players finished them, with the ones you own first.</span>
        </span>
        <span className="hunt-card-go" aria-hidden="true">→</span>
      </a>
    </>
  )
  // Source: a centred row of platform icons; Show / Sort drop-downs centred right below it (same on every view)
  const picker = keepParams => (
    <PlatformPicker linked={linked} value={platform} track="achievements"
      hrefFor={id => `?${new URLSearchParams(Object.fromEntries(Object.entries({ ...keepParams, platform: id }).filter(([, v]) => v)))}`} />
  )
  const filters = (sorts, sortValue, extraKeep = {}) => (
    <div className="me-filters">
      {picker({ view, sort: sortValue, ...extraKeep })}
      <div className="me-tools ach-filters">
        <FilterSelects fields={[{ name: 'sort', label: 'Sort', value: sortValue, options: sorts }]} keep={{ view, platform, ...extraKeep }} />
      </div>
    </div>
  )
  // One view: your games, with Source / Show / Sort drop-downs (old ?view=completed links land on Show: 100%)
  if (view !== 'recent') {
    const SORTS = [['recent', 'Recently played'], ['progress', 'Closest to 100%'], ['unlocked_recent', 'Recently unlocked'], ['unlocked', 'Most unlocked'], ['name', 'A–Z']]
    const SHOWS = [['all', 'All games'], ['in-progress', 'In progress'], ['completed', '100%']]
    const show = SHOWS.some(([id]) => id === sp.show) ? sp.show : view === 'completed' ? 'completed' : 'all'
    const sortBy = SORTS.some(([id]) => id === sp.sort) ? sp.sort : 'recent'   // default: recently played, platinums and 100%s included
    const all = await myGames(user.id, { sort: sortBy === 'unlocked' ? 'playtime' : sortBy, platform, show: show === 'all' ? 'all' : show })
    // The hunt: games with achievements, unfinished first (finished ones at the end unless sorting A-Z / recent)
    let games = all.filter(g => g.total > 0)
    if (sortBy === 'unlocked') games.sort((a, b) => b.unlocked - a.unlocked)
    if (sortBy === 'progress') games = [...games.filter(g => !g.complete), ...games.filter(g => g.complete)]
    return (
      <MeShell user={user} active="achievements" title="Achievements"
        subtitle={`${summary.achievements.toLocaleString()} unlocked across ${games.length.toLocaleString()} games · tap a game to see what’s left`}>
        {views}
        <div className="me-filters">
          {picker({ show, sort: sortBy })}
          <div className="me-tools ach-filters">
            <FilterSelects fields={[{ name: 'show', label: 'Show', value: show, options: SHOWS }, { name: 'sort', label: 'Sort', value: sortBy, options: SORTS }]}
              keep={{ platform }} />
          </div>
        </div>
        {games.length === 0
          ? <p className="empty card">{show === 'completed' ? 'No 100% games yet. Sort by “Closest to 100%” to see the ones you’re nearest.' : 'No achievements yet. Link Steam, PlayStation, Xbox or RetroAchievements on your Profile and sync to see them here.'}</p>
          : <AchGameList games={games} />}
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
