import SyncButton from '@/components/SyncButton'
import { steamConfigured } from '@/lib/steam'
import { psnConfigured } from '@/lib/psn'
import { xboxConfigured } from '@/lib/xbox'
import { raConfigured, raUserUrl } from '@/lib/retroAchievements'

const PLATFORMS = [
  { id: 'steam', name: 'Steam', color: '#66c0f4' },
  { id: 'xbox', name: 'Xbox', color: '#3bd16f' },
  { id: 'playstation', name: 'PlayStation', color: '#3d8bff' },
  { id: 'retro', name: 'RetroAchievements', color: '#f5b335' },
  { id: 'gog', name: 'GOG', color: '#b06bff' },          // coming soon, so last
]
const day = d => (d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'never')

// Linked platforms (link, sync, verify), shown on the Profile page
// `platforms` comes from myPlatforms(userId), loaded by the page
// `first`: the member has nothing linked, so this shows right under their card as a "get started" block,
// with the platforms they can link now ahead of the "coming soon" ones
const canLinkNow = id => (id === 'steam' && steamConfigured()) || (id === 'playstation' && psnConfigured()) || (id === 'xbox' && xboxConfigured()) || (id === 'retro' && raConfigured())
const connectHref = id => (id === 'playstation' ? '/link/playstation' : id === 'retro' ? '/link/retro' : `/api/link/${id}`)

export default function PlatformsSection({ platforms = [], first = false }) {
  const linked = Object.fromEntries(platforms.map(p => [p.platform, p]))
  const count = Object.keys(linked).length
  const list = first ? [...PLATFORMS].sort((a, b) => canLinkNow(b.id) - canLinkNow(a.id)) : PLATFORMS
  return (
    <section id="platforms" className={`profile-platforms${first ? ' plat-first' : ''}`}>
      <div className="section-head">
        {first ? (
          <>
            <h2>Link your first platform</h2>
            <p>Nothing counts toward your cred or the rankings until you link an account. It takes about a minute.</p>
          </>
        ) : (
          <>
            <h2>Platforms</h2>
            <p className="muted">{count} linked · each one you add counts toward your total cred</p>
          </>
        )}
      </div>
      <div className="plat-list">
        {list.map(pl => {
          const l = linked[pl.id]
          const canLink = canLinkNow(pl.id)
          return (
            <div className="plat-row card" key={pl.id} style={{ '--pc': pl.color }}>
              <div className="plat-row-brand"><i className="dot" style={{ background: pl.color }} />{pl.name}{pl.beta && <span className="beta">Beta</span>}</div>
              {l ? (
                <>
                  <div className="plat-row-account">
                    {l.avatar && <img src={l.avatar} alt="" className="plat-avatar" />}
                    <div>
                      <div className="plat-acct-name">{l.name || 'Linked account'}</div>
                      <div className="muted small">
                        {pl.id === 'steam'
                          ? <a href={`https://steamcommunity.com/profiles/${l.accountId}`} target="_blank" rel="noopener">View Steam profile ↗</a>
                          : pl.id === 'playstation'
                            ? <>
                                <a href={`https://psnprofiles.com/${encodeURIComponent(l.name || '')}`} target="_blank" rel="noopener">PSN: {l.name}</a>
                                {!l.verified && <> · <span className="unverified">Unverified</span> · <a href="/link/playstation">Verify to count toward cred</a></>}
                              </>
                            : pl.id === 'xbox'
                              ? <a href={`https://www.xbox.com/play/user/${encodeURIComponent(l.name || '')}`} target="_blank" rel="noopener">Gamertag: {l.name}</a>
                              : pl.id === 'retro'
                                ? <a href={raUserUrl(l.name || '')} target="_blank" rel="noopener">RetroAchievements: {l.name}</a>
                                : l.accountId}
                      </div>
                    </div>
                  </div>
                  <div className="plat-row-stats">
                    <div><b>{l.achievements.toLocaleString()}</b><span>achievements</span></div>
                    <div><b>{l.games.toLocaleString()}</b><span>games</span></div>
                    <div><b>{day(l.lastSynced)}</b><span>last synced</span></div>
                  </div>
                  {['steam', 'playstation', 'xbox', 'retro'].includes(pl.id) &&
                    <SyncButton platform={pl.id} initialStatus={l.syncStatus} initialMessage={l.syncMessage} />}
                </>
              ) : canLink ? (
                <a className="btn-primary plat-connect" href={connectHref(pl.id)} aria-label={`Connect ${pl.name}`}>Connect</a>
              ) : (
                <span className="soon-label">Coming soon</span>
              )}
            </div>
          )
        })}
      </div>
      {!first && (
        <p className="muted small me-note">
          To unlink everything and delete your data, see <a href="/privacy#delete">Privacy &amp; your data</a>.
        </p>
      )}
    </section>
  )
}
