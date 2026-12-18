import { TRENDING } from '@/lib/data'

export default function Trending() {
  return (
    <section className="card feed">
      <h3>Trending unlocks <span>Last 7 days</span></h3>
      {TRENDING.map(t => (
        <div className="it" key={t.id}>
          <div className="ic" aria-hidden="true">{t.icon}</div>
          <div>
            <div className="tx">
              {t.who ? <><b>{t.who}</b> {t.text} <b>{t.subject}</b></> : <><b>{t.subject}</b> {t.text}</>}
            </div>
            <div className="tm">{t.meta}</div>
          </div>
        </div>
      ))}
    </section>
  )
}
