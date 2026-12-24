import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import UserAvatar from '@/components/UserAvatar'
import ShareCard from '@/components/ShareCard'
import { UnlockRows } from '@/components/UnlockRows'
import { currentUser } from '@/lib/users'
import { friendsOf, friendsActivity } from '@/lib/today'
import { levelFor } from '@/lib/dashboard'
import { siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Friends · NerdCred' }

// Friends: your friends ranked by cred (tap one for their profile), what they unlocked lately, and your invite link
export default async function Friends() {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const [friends, activity] = await Promise.all([friendsOf(user.id), friendsActivity(user.id, { limit: 40, days: 30 })])
  const invite = `${siteUrl()}/invite/${user.invite_code}`
  return (
    <MeShell user={user} active="friends" title="Friends" subtitle={friends.length ? `${friends.length} friend${friends.length === 1 ? '' : 's'}` : 'Invite friends to compare cred'}>
      <section className="card">
        <h3>Your friends <span>by Nerd Cred · tap one to see their profile</span></h3>
        {friends.length === 0 ? <p className="empty">No friends yet. Share your link below and anyone who joins with it becomes your friend.</p> : (
          <ol className="friend-list">
            {friends.map((f, i) => (
              <li key={f.id}>
                <a className="game-row" href={`/card/${f.code}`}>
                  <span className="hunt-rank">{i + 1}</span>
                  <UserAvatar user={f.user} size={40} />
                  <div className="gr-body">
                    <div className="gr-name">{f.name}</div>
                    <div className="gr-meta">Level {levelFor(f.cred).level} · {f.achievements.toLocaleString()} achievements · {f.completions} at 100%</div>
                  </div>
                  <div className="hunt-pct"><b>{f.cred.toLocaleString()}</b><span>cred</span></div>
                </a>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="card">
        <h3>Friends just earned <span>last 30 days</span></h3>
        {activity.length ? <UnlockRows items={activity} who /> : <p className="empty">Nothing from friends in the last 30 days.</p>}
      </section>
      <section className="card">
        <h3>Invite friends</h3>
        <p className="muted">Anyone who signs up with your link becomes your friend.</p>
        <ShareCard url={invite} name={user.display_name} />
      </section>
    </MeShell>
  )
}
