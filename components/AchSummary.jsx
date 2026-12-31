import { Cup, TROPHY_COLORS } from './GameRow'
import { levelFor } from '@/lib/dashboard'

const n = x => Number(x || 0).toLocaleString()

// Header for the Achievements page. All sources: your NerdCred score. One source: that platform's own numbers
// (PlayStation looks like the PlayStation app: level, progress ring, total trophies, then platinum → bronze).
export default function AchSummary({ s, platformName }) {
  if (s.platform === 'playstation') {
    const known = s.level != null
    const ring = Math.max(0, Math.min(100, Number(s.levelProgress) || 0))
    return (
      <section className="ach-summary ps">
        <div className="as-top">
          <div className="as-cell">
            <div className="ps-level"><span>{s.level ?? '–'}</span></div>
            <div className="as-label">{known ? `Level ${s.level}` : 'Sync PlayStation to load'}</div>
          </div>
          <div className="as-cell">
            <div className="ps-ring" style={{ '--p': known ? ring : 0 }}><span>{known ? `${ring}%` : '–'}</span></div>
            <div className="as-label">to next level</div>
          </div>
          <div className="as-cell">
            <div className="as-big">{n(s.totalTrophies)}</div>
            <div className="as-label">Total trophies</div>
          </div>
        </div>
        <div className="as-trophies">
          {['platinum', 'gold', 'silver', 'bronze'].map(t => (
            <div key={t} className="as-cell"><Cup color={TROPHY_COLORS[t]} size={44} /><b>{n(s.trophies[t])}</b><span className="as-label">{t}</span></div>
          ))}
        </div>
        <div className="as-foot">{n(s.cred)} NerdCred from PlayStation · {n(s.completions)} at 100%</div>
      </section>
    )
  }
  if (s.platform === 'xbox') {
    return (
      <section className="ach-summary">
        <div className="as-top">
          <div className="as-cell"><div className="as-big">{s.gamerscore != null ? n(s.gamerscore) : '–'}</div><div className="as-label">Gamerscore</div></div>
          <div className="as-cell"><div className="as-big">{n(s.achievements)}</div><div className="as-label">Achievements</div></div>
          <div className="as-cell"><div className="as-big">{n(s.mythics ?? s.completions)}</div><div className="as-label">{s.mythics != null ? 'Mythics' : 'At 100%'}</div></div>
        </div>
        <div className="as-foot">{n(s.cred)} NerdCred from Xbox · {n(s.completions)} at 100%</div>
      </section>
    )
  }
  if (s.platform === 'retro' && s.retro) {
    const r = s.retro
    return (
      <section className="ach-summary">
        <div className="as-top">
          <div className="as-cell"><div className="as-big">{r.points != null ? n(r.points) : '–'}</div><div className="as-label">Hardcore points</div></div>
          <div className="as-cell"><div className="as-big">{n(s.achievements)}</div><div className="as-label">Hardcore achievements</div></div>
          <div className="as-cell"><div className="as-big">{n(r.mastered ?? s.completions)}</div><div className="as-label">Mastered</div></div>
        </div>
        <div className="as-foot">
          {n(s.cred)} NerdCred from RetroAchievements (hardcore only)
          {(r.softcore > 0 || r.softPoints > 0) && <> · Softcore: {n(r.softcore)} unlocks{r.softPoints ? `, ${n(r.softPoints)} points` : ''}{r.completed ? `, ${n(r.completed)} completed` : ''} (don’t count)</>}
        </div>
      </section>
    )
  }
  if (s.platform) {
    return (
      <section className="ach-summary">
        <div className="as-top">
          <div className="as-cell"><div className="as-level">{s.level ?? '–'}</div><div className="as-label">{platformName} level</div></div>
          <div className="as-cell"><div className="as-big">{n(s.achievements)}</div><div className="as-label">Achievements</div></div>
          <div className="as-cell"><div className="as-big">{n(s.completions)}</div><div className="as-label">At 100%</div></div>
        </div>
        <div className="as-foot">{n(s.cred)} NerdCred from {platformName}</div>
      </section>
    )
  }
  const lv = levelFor(s.cred)
  return (
    <section className="ach-summary">
      <div className="as-top">
        <div className="as-cell"><div className="as-big accent">{n(s.cred)}</div><div className="as-label">Total NerdCred</div></div>
        <div className="as-cell"><div className="as-level">{lv.level}</div><div className="as-label">{lv.title}</div></div>
        <div className="as-cell"><div className="as-big">{n(s.achievements)}</div><div className="as-label">Achievements</div></div>
        <div className="as-cell"><div className="as-big">{n(s.completions)}</div><div className="as-label">At 100%</div></div>
      </div>
    </section>
  )
}
