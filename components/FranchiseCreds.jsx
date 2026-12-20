import GameArt from './GameArt'

export default function FranchiseCreds({ franchises }) {
  return (
    <section className="card">
      <h3>Franchise creds <span>Finish every game in a series</span></h3>
      {franchises.length === 0 ? (
        <p className="empty">Franchise creds are coming soon — finish every game in a series to earn one.</p>
      ) : (
        <div className="fr">
          {franchises.map(f => (
            <a className={f.earned ? 'badge' : 'badge locked'} key={f.id} href={f.href} title={`See every ${f.name} game`}>
              <div className={`medal ${f.tone}${f.art?.length ? ' has-art' : ''}`}>
                <span>{f.initials}</span>
                {f.art?.length > 0 && <GameArt sources={f.art} alt="" className="medal-art" hideOnFail />}
              </div>
              <div>
                <div className="ti">{f.name}</div>
                <div className="de">{f.detail}</div>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  )
}
