import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import TrafficChart from '@/components/TrafficChart'
import { SeenButton } from '@/components/AdminBits'
import { currentUser } from '@/lib/users'
import { overview, traffic, trafficSplit, topGames, topClicks, topPages, recentErrors, alerts } from '@/lib/analytics'
import { moderationQueue } from '@/lib/community'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin · NerdCred', robots: { index: false } }

const ago = d => { const s = (Date.now() - new Date(d)) / 1000; return s < 3600 ? `${Math.max(1, Math.round(s / 60))}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago` }

export default async function Admin({ searchParams }) {
  const user = await currentUser()
  if (!user?.is_admin) notFound()
  const range = (await searchParams)?.range === 'week' ? 'week' : 'day'
  const [o, t, games, clicks, pages, errors, a, flagged, split] = await Promise.all([
    overview(), traffic(range), topGames(), topClicks(), topPages(), recentErrors(), alerts(user.id), moderationQueue(), trafficSplit(30),
  ])
  const RPM = 3   // rough ad money per 1,000 page views, for scale only
  const stat = (label, value, href) => <a className={`astat${href ? ' link' : ''}`} href={href || undefined}><b>{value.toLocaleString()}</b><span>{label}</span></a>
  return (
    <>
      <Nav user={user} canSignIn active="admin" />
      <main className="me admin">
        <div className="me-head"><h1>Admin</h1><p>Only admins can see this page.</p></div>

        {(a.errors > 0 || a.flags > 0) && (
          <section className="alerts">
            {a.flags > 0 && <div className="alert warn"><b>{a.flags} new flagged post{a.flags === 1 ? '' : 's'}</b>{a.hidden > 0 && <span> · {a.hidden} hidden after reports</span>} <a href="/admin/community">Review →</a> <SeenButton area="flags" count={a.flags} /></div>}
            {a.errors > 0 && <div className="alert bad"><b>{a.errors} new error{a.errors === 1 ? '' : 's'}</b> <a href="#errors">See below →</a> <SeenButton area="errors" count={a.errors} /></div>}
          </section>
        )}

        <section className="astats">
          {stat('Members', o.members, '/admin/members')}{stat('New this week', o.new7)}{stat('Visitors today', o.visitors_today)}
          {stat('Page views today', o.views_today)}{stat('Visitors (7 days)', o.visitors7)}{stat('Errors (24h)', o.errors24, '#errors')}
          {stat('Reported posts', o.reported + o.hidden, '/admin/community')}{stat('Banned', o.banned, '/admin/members')}
        </section>

        <section className="card">
          <div className="gp-sec-head"><h3>Visitors <span>bars = unique visitors · line = page views</span></h3>
            <div className="sorts"><a className={`chip${range === 'day' ? ' on' : ''}`} href="/admin">Daily</a><a className={`chip${range === 'week' ? ' on' : ''}`} href="/admin?range=week">Weekly</a></div></div>
          <TrafficChart data={t} range={range} />
        </section>

        {/* You vs everyone else: your own use is a stand-in for one engaged member */}
        <section className="card">
          <div className="gp-sec-head"><h3>You vs everyone else <span>page views, last 30 days</span></h3></div>
          <div className="astats split-stats">
            {stat('Your page views', split.my.views)}{stat('Days you used it', split.my.activeDays)}{stat('Your views per active day', split.my.perActiveDay)}
            {stat('Everyone else: page views', split.others.views)}{stat('Everyone else: visitor-days', split.others.visitorDays)}{stat('Their views per visit', split.others.perVisitorDay)}
          </div>
          <p className="muted small">
            If every member used NerdCred like you do ({split.my.perActiveDay} views on a day you use it), 100 daily members would make about {(split.my.perActiveDay * 100).toLocaleString()} page views a day,
            roughly ${Math.round(split.my.perActiveDay * 100 * 30 / 1000 * RPM).toLocaleString()} a month from ads at ~${RPM} per 1,000 views. &ldquo;You&rdquo; = admin and test accounts, plus any browser ever signed in as one.
          </p>
          <table className="split-table">
            <thead><tr><th>Day</th><th>You</th><th>Everyone else</th><th>Their visitors</th></tr></thead>
            <tbody>{[...split.days].reverse().filter(r => r.myViews || r.otherViews).slice(0, 14).map(r => (
              <tr key={String(r.day)}><td>{new Date(r.day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td><td>{r.myViews}</td><td>{r.otherViews}</td><td>{r.otherVisitors}</td></tr>
            ))}</tbody>
          </table>
        </section>

        <div className="admin-grid">
          <section className="card"><h3>Most viewed games <span>7 days</span></h3>
            {games.length ? <ol className="arank">{games.map(g => <li key={g.href}><a href={g.href}>{g.name}</a><span>{g.views} views · {g.visitors} visitors</span></li>)}</ol> : <p className="empty">No game page views yet.</p>}
          </section>
          <section className="card"><h3>Most clicked <span>7 days</span></h3>
            {clicks.length ? <ol className="arank">{clicks.map(c => <li key={c.target}><b>{c.target}</b><span>{c.clicks} clicks · {c.visitors} visitors</span></li>)}</ol> : <p className="empty">No clicks tracked yet.</p>}
          </section>
          <section className="card"><h3>Top pages <span>7 days</span></h3>
            {pages.length ? <ol className="arank">{pages.map(p => <li key={p.page}><b>{p.page}</b><span>{p.views} views</span></li>)}</ol> : <p className="empty">No views yet.</p>}
          </section>
          <section className="card"><h3>Flagged posts</h3>
            {flagged.length ? <ul className="arank">{flagged.slice(0, 6).map(p => <li key={p.id}><a href={`/community/t/${p.thread_id}`}>{p.title}</a><span>{p.author} · {p.reports} report{p.reports === 1 ? '' : 's'}{p.hidden ? ' · hidden' : ''}</span></li>)}</ul> : <p className="empty">Nothing flagged. 🎉</p>}
            <a className="chip" href="/admin/community">Open moderation</a>
          </section>
        </div>

        <section className="card" id="errors"><h3>Errors <span>last 14 days, grouped</span></h3>
          {errors.length ? (
            <ul className="errors">{errors.map((e, i) => (
              <li key={i}><details><summary><b>{e.message}</b><span>{e.source} · {e.times}× · last {ago(e.last_at)}{e.path ? ` · ${e.path}` : ''}</span></summary>{e.stack && <pre>{e.stack}</pre>}</details></li>
            ))}</ul>
          ) : <p className="empty">No errors. 🎉</p>}
        </section>
      </main>
      <Footer signedIn />
    </>
  )
}
