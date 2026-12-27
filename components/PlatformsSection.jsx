import SyncButton from '@/components/SyncButton'
import { steamConfigured } from '@/lib/steam'
import { psnConfigured } from '@/lib/psn'
import { xboxConfigured } from '@/lib/xbox'

const PLATFORMS = [
  { id: 'steam', name: 'Steam', color: '#66c0f4' },
  { id: 'xbox', name: 'Xbox', color: '#3bd16f' },
  { id: 'playstation', name: 'PlayStation', color: '#3d8bff', beta: true },
  { id: 'gog', name: 'GOG', color: '#b06bff' },
  { id: 'retro', name: 'RetroAchievements', color: '#f5b335' },
]
const day = d => (d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'never')

// Linked platforms (link, sync, verify), shown on the Profile page
// `platforms` comes from myPlatforms(userId), loaded by the page
export default function PlatformsSection({ platforms = [] }) {
  const linked = Object.fromEntries(platforms.map(p => [p.platform, p]))
  const count = Object.keys(linked).length
  return (
    <section id="platforms" className="profile-platforms">
      <div className="section-head">
        <h2>Platforms</h2>
        <p className="muted">{count} linked · each one you add counts toward your total cred</p>
      </div>
      <div className="plat-list">
        {PLATFORMS.map(pl => {
          const l = linked[pl.id]
          const canLink = (pl.id === 'steam' && steamConfigured()) || (pl.id === 'playstation' && psnConfigured()) || (pl.id === 'xbox' && xboxConfigured())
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
                              : l.accountId}
                      </div>
                    </div>
                  </div>
                  <div className="plat-row-stats">
                    <div><b>{l.achievements.toLocaleString()}</b><span>achievements</span></div>
                    <div><b>{l.games.toLocaleString()}</b><span>games</span></div>
                    <div><b>{day(l.lastSynced)}</b><span>last synced</span></div>
                  </div>
                  {['steam', 'playstation', 'xbox'].includes(pl.id) &&
                    <SyncButton platform={pl.id} initialStatus={l.syncStatus} initialMessage={l.syncMessage} />}
                </>
              ) : canLink ? (
                <a className="btn-primary plat-connect" href={pl.id === 'playstation' ? '/link/playstation' : `/api/link/${pl.id}`}>Connect {pl.name}</a>
              ) : (
                <span className="soon-label">Coming soon</span>
              )}
            </div>
          )
        })}
      </div>
      <p className="muted small me-note">
        To unlink everything and delete your data, see <a href="/privacy#delete">Privacy &amp; your data</a>.
      </p>
    </section>
  )
}
