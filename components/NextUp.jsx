import GameArt from './GameArt'

export default function NextUp({ recommendations, signedIn }) {
  return (
    <section className="card">
      <h3>Next up for you <span>{signedIn ? 'Closest to 100% in your library' : 'Picked by AI from your play history'}</span></h3>
      {recommendations.length === 0 ? (
        <p className="empty">Connect Steam and sync to see which games you're closest to finishing.</p>
      ) : (
        <div className="next">
          {recommendations.map(r => (
            <article className="rec" key={r.id}>
              <div className="art">
                {r.art && <GameArt sources={[r.art.header]} alt={r.gameName} className="art-img" />}
                <span className="tag">{r.tag}</span>
              </div>
              <div className="body">
                <div className="ti">{r.gameName}</div>
                <div className="de">{r.reason}</div>
                <div className="pts">+{r.cred.toLocaleString()} cred</div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
