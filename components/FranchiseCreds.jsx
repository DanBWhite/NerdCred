export default function FranchiseCreds({ franchises }) {
  return (
    <section className="card">
      <h3>Franchise creds <span>Finish every game in a series</span></h3>
      {franchises.length === 0 ? (
        <p className="empty">Franchise creds are coming soon — finish every game in a series to earn one.</p>
      ) : (
        <div className="fr">
          {franchises.map(f => (
            <div className={f.earned ? 'badge' : 'badge locked'} key={f.id}>
              <div className={`medal ${f.tone}`}>{f.initials}</div>
              <div>
                <div className="ti">{f.name}</div>
                <div className="de">{f.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
