import DiscoverRows from './DiscoverRows'
import { forYou } from '@/lib/discover'

// "For you" rows on Explore. Rendered inside <Suspense>, so the page shows at once and these stream in.
export default async function ForYouRows({ userId }) {
  const mine = await forYou(userId).catch(err => { console.error('[explore] for you failed', err); return [] })
  if (!mine.length) return <p className="muted">Link Steam and play a few games: picks from your favourite series, studios and styles show up here.</p>
  return <DiscoverRows rows={mine} />
}

// Grey placeholder rows while the picks load
export function ForYouSkeleton() {
  return (
    <div className="rows-skeleton" aria-busy="true" aria-label="Loading picks for you">
      {[0, 1].map(r => (
        <div className="row-sk" key={r}>
          <div className="sk sk-title" />
          <div className="sk-track">{Array.from({ length: 6 }, (_, i) => <div className="sk sk-tile" key={i} />)}</div>
        </div>
      ))}
    </div>
  )
}
