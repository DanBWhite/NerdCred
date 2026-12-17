import { FRANCHISES } from '@/lib/data'

export default function FranchiseCreds() {
  return (
    <section className="card">
      <h3>Franchise creds <span>Finish every game in a series</span></h3>
      <div className="fr">
        {FRANCHISES.map(f => (
          <div className={f.earned ? 'badge' : 'badge locked'} key={f.id}>
            <div className={`medal ${f.tone}`}>{f.initials}</div>
            <div>
              <div className="ti">{f.name}</div>
              <div className="de">{f.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
