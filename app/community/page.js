import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import ThreadList from '@/components/ThreadList'
import { NewThreadForm, PostGate } from '@/components/CommunityForms'
import { RULES } from '@/lib/communityRules'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { listThreads, openGameBoards, posterStatus, GAME_BOARD_MIN_PLAYERS } from '@/lib/community'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Community · NerdCred', description: 'The NerdCred hunting board: talk achievements, share tips and find your next hunt.', alternates: { canonical: '/community' } }

export default async function Community() {
  const user = await currentUser()
  const [threads, boards, st] = await Promise.all([listThreads(null), openGameBoards(), posterStatus(user)])
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="community" />
      <main className="me community">
        <div className="me-head">
          <h1>Community</h1>
          <p>The Hunting board: talk achievements, share tips, ask for help. Each game gets its own board once {GAME_BOARD_MIN_PLAYERS} NerdCred members play it.</p>
        </div>
        <section className="card">
          <div className="gp-sec-head"><h3>Hunting board</h3>{st.can && <NewThreadForm placeholder="Share a hunt, ask for help, brag a little…" />}</div>
          {!st.can && <PostGate reason={st.reason} />}
          <ThreadList threads={threads} empty="No threads yet. Start the first one!" />
        </section>
        {boards.length > 0 && (
          <section className="card">
            <h3>Game boards</h3>
            <ul className="threads">
              {boards.map(b => (
                <li key={b.id}><a href={`/game/${b.platform}/${encodeURIComponent(b.external_id)}#community`}>
                  <b>{b.name}</b><span>{b.players} members play it · {b.threads} thread{b.threads === 1 ? '' : 's'}</span>
                </a></li>
              ))}
            </ul>
          </section>
        )}
        <details className="card rules-card">
          <summary><h3>Community rules</h3></summary>
          <ul className="rules">{RULES.map(r => <li key={r}>{r}</li>)}</ul>
        </details>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
