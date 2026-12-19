import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { ReplyForm, PostGate, ReportButton } from '@/components/CommunityForms'
import { ago } from '@/components/ThreadList'
import UserAvatar from '@/components/UserAvatar'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { getThread, posterStatus } from '@/lib/community'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Thread · NerdCred Community' }

export default async function Thread({ params }) {
  const { id } = await params
  const user = await currentUser()
  const t = await getThread(id, { includeHidden: Boolean(user?.is_mod) })
  if (!t) notFound()
  const st = await posterStatus(user)
  const board = t.game_id
    ? { label: t.game_name, href: `/game/${t.game_platform}/${encodeURIComponent(t.game_external_id)}#community` }
    : { label: 'Hunting board', href: '/community' }
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="community" />
      <main className="me community">
        <nav className="crumbs" aria-label="Breadcrumb">
          <span><a href="/community">Community</a><i>›</i></span>
          {t.game_id && <span><a href={board.href}>{board.label}</a><i>›</i></span>}
          <b aria-current="page">{t.title}</b>
        </nav>
        <h1 className="thread-title">{t.title}{t.hidden && <span className="hidden-tag">Hidden</span>}</h1>
        <div className="posts">
          {t.posts.map(p => (
            <article key={p.id} className={`post card${p.hidden ? ' is-hidden' : ''}`}>
              <header><UserAvatar user={{ display_name: p.author, avatar_costume: p.avatar_costume, avatar_tint: p.avatar_tint, avatar_icon: p.avatar_icon }} size={28} /><b>{p.author}</b>{p.title_label && <span className="post-title">{p.title_label}</span>}{p.founding && <span className="founding-badge">★ Founding</span>}<span className="muted small">{ago(p.created_at)}</span></header>
              <div className="post-body">{p.body}</div>
              <footer>
                {p.hidden && <span className="hidden-tag">Hidden after {p.reports} reports</span>}
                {user && user.id !== p.user_id && !p.hidden && <ReportButton postId={p.id} />}
              </footer>
            </article>
          ))}
        </div>
        {st.can ? <ReplyForm threadId={t.id} /> : <PostGate reason={st.reason} />}
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
