// Which classic systems a handheld can emulate (Works great / Should run), from its chip. Retro Corner and handheld pages.
export default function SystemTiers({ systems = [], title }) {
  if (!systems.some(s => s.support)) return null
  return (
    <section className="card retro-systems">
      <h3>{title}</h3>
      {[['great', 'Works great', 'Every game with achievements for these systems should play well.'],
        ['should', 'Should run', 'Usually runs, but it depends on the game: check player reports before you start.']].map(([k, label, note]) => {
        const list = systems.filter(s => s.support === k)
        return list.length > 0 && (
          <div key={k} className="retro-sys-group">
            <span className={`flabel sys-${k}`}>{label}</span>
            <div className="retro-sys-chips">{list.map(s => <span key={s.console} className="chip">{s.console} <i>{s.games.toLocaleString()}</i></span>)}</div>
            <p className="muted small">{note}</p>
          </div>
        )
      })}
      <p className="muted small">Based on how much power each system takes to emulate and the device's chip. Numbers are games with a RetroAchievements set.</p>
    </section>
  )
}
