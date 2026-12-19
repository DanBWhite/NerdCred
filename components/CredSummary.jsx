import InviteButton from './InviteButton'

// Compact "your cred" card shown on the home/explore page for signed-in members.
import UserAvatar from './UserAvatar'

export default function CredSummary({ name, user, profile: p, inviteUrl, topPlatform }) {
  return (
    <section className="cred-summary card">
      <div className="cs-left">
        <div className="cs-hello">{user && <UserAvatar user={user} size={28} />} Welcome back, <b>{name}</b>{user?.title_label && <em className="cs-title"> · {user.title_label}</em>}{p.founding && <span className="founding-badge">★ Founding Hunter</span>}</div>
        <div className="cs-score">{p.totalCred.toLocaleString()}<span> cred</span></div>
        <div className="cs-sub">
          Level <b>{p.level} · {p.levelTitle}</b>
          {p.worldRank ? <> · Rank <b>#{p.worldRank.toLocaleString()}</b></> : null}
          {topPlatform ? <> · Mostly on <b>{topPlatform}</b></> : null}
        </div>
        <div className="bar cs-bar"><i style={{ width: `${Math.round(p.levelProgress * 100)}%` }} /></div>
        <div className="cs-next">{p.credToNextLevel.toLocaleString()} cred to Level {p.level + 1}</div>
      </div>
      <div className="cs-stats">
        {p.stats.slice(0, 3).map(s => (
          <a key={s.label} href={s.href} className="cs-stat">
            <b>{s.value.toLocaleString()}</b><span>{s.label}</span>
          </a>
        ))}
      </div>
      <div className="cs-actions">
        <a className="cs-btn primary" href="/">My dashboard</a>
        {inviteUrl && <InviteButton url={inviteUrl} className="cs-btn ghost" />}
      </div>
    </section>
  )
}
