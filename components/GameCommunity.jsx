import ThreadList from './ThreadList'
import { NewThreadForm, PostGate } from './CommunityForms'

// Community section on a game page: most-watched videos, Reddit, and the game's board.
export default function GameCommunity({ game, videos, reddit, board, threads, poster }) {
  return (
    <section className="card gp-community" id="community">
      <div className="gp-sec-head"><h3>Community</h3><a className="chip reddit" data-track="reddit" href={reddit} target="_blank" rel="noopener noreferrer">Find it on Reddit ↗</a></div>
      {videos.length > 0 && (
        <>
          <h4 className="sub">Most watched</h4>
          <div className="vid-grid">
            {videos.map(v => (
              <a key={v.videoId} className="vid" data-track="community video" href={`https://www.youtube.com/watch?v=${v.videoId}`} target="_blank" rel="noopener noreferrer">
                <img src={`https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`} alt="" loading="lazy" />
                <b>{v.title}</b><span>{v.channel}</span>
              </a>
            ))}
          </div>
        </>
      )}
      <h4 className="sub">Discussion</h4>
      {board.open ? (
        <>
          {poster.can ? <NewThreadForm gameId={game.id} placeholder={`Talk ${game.name}: tips, questions, funny moments…`} /> : <PostGate reason={poster.reason} />}
          <ThreadList threads={threads} empty={`No ${game.name} threads yet. Start one!`} />
        </>
      ) : (
        <div className="board-soon">
          <p><b>{game.name}</b>’s board opens when {board.needed} NerdCred members play it.</p>
          <div className="bar"><i style={{ width: `${Math.min(100, Math.round(100 * board.players / board.needed))}%` }} /></div>
          <p className="muted small">{board.players}/{board.needed} so far. Until then, chat on the <a href="/community">Hunting board</a>.</p>
        </div>
      )}
    </section>
  )
}
