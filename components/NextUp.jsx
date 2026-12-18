import { RECOMMENDATIONS } from '@/lib/data'

export default function NextUp() {
  return (
    <section className="card">
      <h3>Next up for you <span>Picked by AI from your play history</span></h3>
      <div className="next">
        {RECOMMENDATIONS.map(r => (
          <article className="rec" key={r.id}>
            <div className="art"><span className="tag">{r.tag}</span></div>
            <div className="body">
              <div className="ti">{r.gameName}</div>
              <div className="de">{r.reason}</div>
              <div className="pts">+{r.cred.toLocaleString()} cred</div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
