import UserAvatar from './UserAvatar'
import ShareCard from './ShareCard'

export default function ScoreHero({ profile: p, user, cardUrl = null }) {
  return (
    <section className="card hero">
      <div className="score">
        {user && (
          <a className="hero-who" href="/me/profile" title="Change your title and avatar">
            <UserAvatar user={user} size={44} />
            <span><b>{user.display_name}</b><em>{user.title_label || p.levelTitle}</em></span>
          </a>
        )}
        <div className="label">Total Nerd Cred{p.founding && <span className="founding-badge" title="One of NerdCred's first 100 members">★ Founding Hunter</span>}</div>
        <div className="big">{p.totalCred.toLocaleString()}<em>.</em></div>
        <div className="sub">
          {p.worldRank ? <>Rank <b>#{p.worldRank.toLocaleString()}</b> worldwide</> : 'Unranked — earn some cred to join the board'}
          {p.friendRank ? <> · <b>#{p.friendRank}</b> among friends</> : null}
        </div>
      </div>
      <div className="lvl">
        <div className="lvl-row">
          <span>Level <b>{p.level} · {p.levelTitle}</b></span>
          <span><b>{p.credToNextLevel.toLocaleString()}</b> cred to Level {p.level + 1}</span>
        </div>
        <div className="bar"><i style={{ width: `${Math.round(p.levelProgress * 100)}%` }} /></div>
        <div className="chips">
          {p.stats.map(s => s.href ? (
            <a className="chip chip-link" href={s.href} key={s.label}>
              <div className="n">{s.value.toLocaleString()}</div>
              <div className="t">{s.label} <span className="chip-arrow">→</span></div>
            </a>
          ) : (
            <div className="chip" key={s.label}>
              <div className="n">{s.value.toLocaleString()}</div>
              <div className="t">{s.label}</div>
            </div>
          ))}
        </div>
        {cardUrl && (
          <div className="hero-card-actions">
            <ShareCard url={cardUrl} name={user?.display_name || 'My'} />
            <a className="btn-ghost" href="/me/card">Customize my card</a>
          </div>
        )}
      </div>
    </section>
  )
}
