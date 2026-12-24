import GameArt from './GameArt'

// Franchise creds as list rows (like the achievements page): the series art on the left, details on the right
export default function FranchiseCreds({ franchises, limit = null, bare = false, id }) {
  const list = limit ? franchises.slice(0, limit) : franchises
  const Wrap = bare ? 'div' : 'section'
  return (
    <Wrap className={bare ? undefined : 'card'} id={id}>
      {!bare && <h3>Franchise creds <span>Finish every game in a series</span></h3>}
      {list.length === 0 ? (
        <p className="empty">Franchise creds are coming soon — finish every game in a series to earn one.</p>
      ) : (
        <div className="game-list">
          {list.map(f => (
            <a className={`game-row fr-row${f.earned ? ' complete' : ' locked'}`} key={f.id} href={f.href} title={`See every ${f.name} game`}>
              <div className={`gr-art fr-art ${f.tone}`}>
                <span className="fr-initials">{f.initials}</span>
                {f.art?.length > 0 && <GameArt sources={f.art} alt="" className="gr-img" hideOnFail />}
              </div>
              <div className="gr-body">
                <div className="gr-name">{f.name}</div>
                <div className="gr-meta">{f.detail}</div>
              </div>
            </a>
          ))}
        </div>
      )}
    </Wrap>
  )
}
