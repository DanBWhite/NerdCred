import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { MemberActions } from '@/components/AdminBits'
import { currentUser } from '@/lib/users'
import { listMembers } from '@/lib/analytics'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Members · Admin · NerdCred', robots: { index: false } }

export default async function Members({ searchParams }) {
  const user = await currentUser()
  if (!user?.is_admin) notFound()
  const q = (await searchParams)?.q || ''
  const members = await listMembers({ q })
  return (
    <>
      <Nav user={user} canSignIn active="admin" />
      <main className="me admin">
        <nav className="crumbs"><span><a href="/admin">Admin</a><i>›</i></span><b>Members</b></nav>
        <div className="me-head"><h1>Members</h1><p>Promote to moderator (can review flagged posts) or admin (everything), or ban. Banned members are signed out and can’t sign back in.</p></div>
        <form className="mem-search" action="/admin/members"><input className="search" name="q" defaultValue={q} placeholder="Search name or email" /><button className="chip">Search</button></form>
        <div className="members">
          {members.map(m => (
            <div key={m.id} className={`member card${m.banned_at ? ' banned' : ''}`}>
              <div className="mem-main">
                <b>{m.display_name}{m.founding && <span className="founding-badge">★</span>}{m.cognito_admin && <span className="role-tag">Cognito admin</span>}{m.banned_at && <span className="role-tag bad">Banned</span>}</b>
                <span>{m.email} · joined {new Date(m.created_at).toLocaleDateString()} · {m.cred.toLocaleString()} cred · {m.posts} posts · {(m.platforms || []).join(', ') || 'no platforms'}</span>
                {m.ban_reason && <span className="muted small">Ban reason: {m.ban_reason}</span>}
              </div>
              {m.id === user.id ? <span className="muted small">That’s you</span> : <MemberActions m={m} />}
            </div>
          ))}
          {members.length === 0 && <p className="card empty">No members match.</p>}
        </div>
      </main>
      <Footer signedIn />
    </>
  )
}
