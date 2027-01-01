import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import UserAvatar from '@/components/UserAvatar'
import ShareCard from '@/components/ShareCard'
import { UnlockRows } from '@/components/UnlockRows'
import MiniSection from '@/components/MiniSection'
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
      {/* Same as My cred: 4 shown on desktop (2 across), 2 on phones; Show more opens the rest right here */}
      <MiniSection title="Your friends" subtitle="by Nerd Cred · tap one to see their profile" count={friends.length} track="friends list"
        first={friends.length ? friendRows(friends.slice(0, 4), 0) : null} rest={friends.length > 4 ? friendRows(friends.slice(4), 4) : null}
        firstCount={Math.min(friends.length, 4)} empty="No friends yet. Share your link below and anyone who joins with it becomes your friend." />
      <MiniSection title="Friends just earned" subtitle="last 30 days" count={activity.length} track="friends activity"
        first={activity.length ? <UnlockRows items={activity.slice(0, 4)} who /> : null} rest={activity.length > 4 ? <UnlockRows items={activity.slice(4)} who /> : null}
        firstCount={Math.min(activity.length, 4)} empty="Nothing from friends in the last 30 days." />
      <section className="card">
        <h3>Invite friends</h3>
        <p className="muted">Anyone who signs up with your link becomes your friend.</p>
        <ShareCard url={invite} name={user.display_name} />
      </section>
    </MeShell>
  )
}

// Friend rows ranked by cred (start = rank offset for the rows after the first four)
function friendRows(list, start) {
  return (
    <ol className="friend-list game-list" start={start + 1}>
            {list.map((f, i) => (
              <li key={f.id}>
                <a className="game-row" href={`/card/${f.code}`}>
                  <span className="hunt-rank">{start + i + 1}</span>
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
  )
}
