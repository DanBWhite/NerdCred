import GameArt from './GameArt'

const Row = ({ href, children, ...rest }) => href ? <a href={href} {...rest}>{children}</a> : <div {...rest}>{children}</div>

export default function Trending({ items, subtitle = 'Last 7 days' }) {
  return (
    <section className="card feed">
      <h3>Recent unlocks <span>{subtitle}</span></h3>
      {items.length === 0 && <p className="empty">No unlocks from you or your friends this week yet. Go earn one.</p>}
      {items.map(t => (
        <Row className="it" key={t.id} href={t.href}>
          {t.art
            ? <GameArt sources={[t.art.header]} alt={t.subject} className="ic ic-img" />
            : <div className="ic" aria-hidden="true">{t.icon}</div>}
          <div>
            <div className="tx">
              {t.who ? <><b>{t.who}</b> {t.text} <b>{t.subject}</b></> : <><b>{t.subject}</b> {t.text}</>}
            </div>
            <div className="tm">{t.meta}</div>
          </div>
        </Row>
      ))}
    </section>
  )
}
