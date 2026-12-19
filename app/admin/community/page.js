import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { ModButtons } from '@/components/CommunityForms'
import { currentUser } from '@/lib/users'
import { moderationQueue } from '@/lib/community'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Moderation · NerdCred', robots: { index: false } }

export default async function Moderation() {
  const user = await currentUser()
  if (!user?.is_admin) notFound()
  const queue = await moderationQueue()
  return (
    <>
      <Nav user={user} canSignIn active="community" />
      <main className="me community">
        <div className="me-head"><h1>Moderation</h1><p>Reported and hidden posts. Restore clears the reports; Delete removes the post (or the whole thread if it’s the first post).</p></div>
        {queue.length === 0 ? <p className="card empty">Nothing to review. 🎉</p> : (
          <div className="posts">
            {queue.map(p => (
              <article key={p.id} className={`post card${p.hidden ? ' is-hidden' : ''}`}>
                <header><b>{p.author}</b><span className="muted small">in <a href={`/community/t/${p.thread_id}`}>{p.title}</a> · {p.reports} report{p.reports === 1 ? '' : 's'}{p.hidden ? ' · hidden' : ''}</span></header>
                <div className="post-body">{p.body}</div>
                <footer><ModButtons postId={p.id} /></footer>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer signedIn />
    </>
  )
}
