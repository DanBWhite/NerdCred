import { query } from '@/lib/db'
import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import CredCard from '@/components/CredCard'
import AchGameList from '@/components/AchGameList'
import { cardFor, rankFor, unverifiedPlatforms } from '@/lib/card'
import { myGames } from '@/lib/library'
import { currentUser } from '@/lib/users'
import { authConfigured, siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { code } = await params
  const c = await cardFor({ code }).catch(() => null)
  if (!c) return { title: 'NerdCred' }
  const title = `${c.name} · ${c.cred.toLocaleString()} Nerd Cred`
  const description = `Level ${c.level} ${c.title} · ${c.achievements.toLocaleString()} achievements · ${c.completions} at 100%. Join NerdCred and compare cred.`
  return { title, description, openGraph: { title, description, url: `${siteUrl()}/card/${code}`, siteName: 'NerdCred' } }
}

const n = x => Number(x || 0).toLocaleString()

// "You vs them": shown to signed-in visitors on someone else's profile
function Compare({ me, them, myRank, theirRank }) {
  const rows = [['Nerd Cred', me.cred, them.cred], ['Rank', myRank?.rank, theirRank?.rank, true], ['Achievements', me.achievements, them.achievements],
    ['Games at 100%', me.completions, them.completions], ['Level', me.level, them.level]]
  return (
    <section className="card profile-compare" id="compare">
      <h3>You vs {them.name}</h3>
      <div className="pc-grid">
        <b /><b>You</b><b>{them.name}</b>
        {rows.map(([label, a, b, lowerWins]) => {
          const win = a == null || b == null || a === b ? 0 : (lowerWins ? a < b : a > b) ? 1 : -1
          return [<span key={label}>{label}</span>,
            <span key={`${label}-a`} className={win > 0 ? 'win' : ''}>{label === 'Rank' && a ? '#' : ''}{a == null ? '–' : n(a)}</span>,
            <span key={`${label}-b`} className={win < 0 ? 'win' : ''}>{label === 'Rank' && b ? '#' : ''}{b == null ? '–' : n(b)}</span>]
        })}
      </div>
    </section>
  )
}

// Someone's shared cred card, then (unless they made it private) their full profile: rank, every game with
// achievements and what they've unlocked. Signed-in visitors also get "You vs them" and an Add friend button.
export default async function CardPage({ params }) {
  const { code } = await params
  const [card, viewer] = await Promise.all([cardFor({ code }), currentUser()])
  if (!card) notFound()
  const own = viewer && viewer.invite_code === code
  const open = own || !card.private
  const [rank, hidden, games0, mine, friends] = await Promise.all([
    open ? rankFor(card.userId) : null,
    open ? unverifiedPlatforms(card.userId) : [],
    open ? myGames(card.userId, { sort: 'unlocked_recent' }) : [],
    viewer && !own ? cardFor({ userId: viewer.id }) : null,
    // Already friends? Then no Add friend button
    viewer && !own ? query('SELECT 1 FROM friendships WHERE user_id = $1 AND friend_id = $2', [viewer.id, card.userId]).then(r => r.rows.length > 0).catch(() => false) : false,
  ])
  const games = games0.filter(g => g.total > 0 && g.unlocked > 0 && !hidden.includes(g.platform))
  const myRank = mine ? await rankFor(viewer.id) : null
  return (
    <>
      <Nav user={viewer} canSignIn={authConfigured()} active="explore" />
      <main className="card-page">
        <CredCard card={card} />
        {open && rank && <p className="profile-rank">Ranked <b>#{n(rank.rank)}</b> of {n(rank.members)} members</p>}
        <div className="card-cta">
          {own ? (
            <><p>This is your card. {card.private ? 'Your profile is private: people with the link only see this card.' : 'Anyone with the link sees it, plus your games and achievements below.'}</p><a className="btn-ghost" href="/me/card">Customize it</a></>
          ) : friends ? (
            <>
              <h2>You and {card.name} are friends</h2>
              <p>You’re on each other’s friends leaderboard.</p>
              <div className="cta-row">
                {mine && open && <a className="btn-primary" href="#compare">Compare with me</a>}
                <a className="btn-ghost" href="/friends">Your friends</a>
              </div>
            </>
          ) : (
            <>
              <h2>{viewer ? `Add ${card.name} as a friend` : `Join ${card.name} on NerdCred`}</h2>
              <p>Every achievement, every platform, one score. {viewer ? 'Compare cred on your friends leaderboard.' : 'Sign up free, link Steam, PlayStation, Xbox or RetroAchievements, and see how your cred stacks up.'}</p>
              <div className="cta-row">
                <a className="btn-primary" href={`/invite/${code}`} data-track="card: join">{viewer ? 'Add friend' : 'Sign up and compare with me'}</a>
                {mine && open && <a className="btn-ghost" href="#compare">Compare with me</a>}
              </div>
            </>
          )}
        </div>
        {mine && open && <Compare me={mine} them={card} myRank={myRank} theirRank={rank} />}
        {open && games.length > 0 && (
          <section className="profile-games">
            <h2>{own ? 'Your' : `${card.name}’s`} games <small>{n(games.length)} · tap a game to see every achievement</small></h2>
            <AchGameList games={games} source={`/api/card/${code}/game`} />
          </section>
        )}
        {!open && <p className="muted profile-private">{card.name} keeps their games private.</p>}
      </main>
      <Footer signedIn={Boolean(viewer)} />
    </>
  )
}
