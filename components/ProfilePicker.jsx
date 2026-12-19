'use client'

import { useState } from 'react'
import NerdSprite from './NerdSprite'

async function save(body) {
  const r = await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Couldn’t save')
}

// Wear an earned title; pick an avatar: a nerd outfit (from earned titles) or an unlocked achievement icon.
export default function ProfilePicker({ name, initial, earned, next, outfits, icons }) {
  const [title, setTitle] = useState(initial.titleKey)
  const [avatar, setAvatar] = useState(initial.avatar)          // { type: 'nerd', costume, tint } | { type: 'icon', icon, id } | null
  const [tab, setTab] = useState(initial.avatar?.type === 'icon' ? 'icons' : 'nerd')
  const [msg, setMsg] = useState(null)
  const wearing = earned.find(t => t.key === title)

  const pickTitle = async t => { const prev = title; setTitle(t.key); setMsg(null); try { await save({ title: t.key }); setMsg(`Now wearing “${t.label}”`) } catch (e) { setTitle(prev); setMsg(e.message) } }
  const pickNerd = async o => { const prev = avatar; setAvatar({ type: 'nerd', ...o }); setMsg(null); try { await save({ avatar: { type: 'nerd', costume: o.costume } }); setMsg('Avatar updated') } catch (e) { setAvatar(prev); setMsg(e.message) } }
  const pickIcon = async a => { const prev = avatar; setAvatar({ type: 'icon', icon: a.icon, id: a.id }); setMsg(null); try { await save({ avatar: { type: 'icon', achievementId: a.id } }); setMsg('Avatar updated') } catch (e) { setAvatar(prev); setMsg(e.message) } }

  return (
    <div className="profile-picker">
      <section className="card pp-preview">
        <div className="pp-avatar">
          {avatar?.type === 'icon'
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={avatar.icon} alt="" />
            : <NerdSprite costume={avatar?.costume || 'nerd'} tint={avatar?.tint || '#2f80d1'} size={120} />}
        </div>
        <div>
          <div className="pp-name">{name}</div>
          <div className="pp-title" style={{ color: wearing?.tint }}>{wearing ? wearing.label : 'No title yet. Pick one below.'}</div>
          <p className="muted small">Your title and avatar show on your dashboard, in the menu and on leaderboards.</p>
          {msg && <p className="pp-msg">{msg}</p>}
        </div>
      </section>

      <section className="card">
        <h3>Your titles <span>Tap one to wear it</span></h3>
        {earned.length === 0 ? <p className="empty">Earn cred to unlock your first title.</p> : (
          <div className="t-grid">
            {earned.map(t => (
              <button key={t.key} type="button" data-track="title: wear" className={`t-card${title === t.key ? ' on' : ''}`} style={{ '--t': t.tint }} onClick={() => pickTitle(t)}>
                <NerdSprite costume={t.costume} tint={t.tint} size={64} />
                <span className="t-kind">{t.kind}</span><b>{t.label}</b><em>{t.how}</em>
                {title === t.key && <i className="t-worn">Wearing</i>}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="gp-sec-head"><h3>Avatar</h3>
          <div className="nu-tabs" role="tablist">
            <button role="tab" className={tab === 'nerd' ? 'on' : ''} onClick={() => setTab('nerd')}>Pixel nerd</button>
            <button role="tab" className={tab === 'icons' ? 'on' : ''} onClick={() => setTab('icons')}>Achievement icons <i>{icons.length}</i></button>
          </div>
        </div>
        {tab === 'nerd' ? (
          <>
            <p className="muted small">Every title you earn unlocks its outfit.</p>
            <div className="outfits">
              {outfits.map(o => (
                <button key={o.costume} type="button" data-track="avatar: outfit" className={`outfit${avatar?.type === 'nerd' && avatar.costume === o.costume ? ' on' : ''}`} style={{ '--t': o.tint }} onClick={() => pickNerd(o)}>
                  <NerdSprite costume={o.costume} tint={o.tint} size={72} /><span>{o.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : icons.length === 0 ? <p className="empty">Unlock achievements to use their icons as your avatar.</p> : (
          <>
            <p className="muted small">Any achievement you’ve unlocked, rarest first.</p>
            <div className="icons">
              {icons.map(a => (
                <button key={a.id} type="button" data-track="avatar: icon" title={`${a.name} · ${a.game}`} className={`icon-pick${avatar?.type === 'icon' && avatar.id === a.id ? ' on' : ''}`} onClick={() => pickIcon(a)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.icon} alt={a.name} loading="lazy" />
                  {a.percent != null && a.percent < 5 && <i>{a.percent < 1 ? a.percent.toFixed(1) : Math.round(a.percent)}%</i>}
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {next.length > 0 && (
        <section className="card">
          <h3>Almost there <span>Titles you’re closest to</span></h3>
          <div className="t-next">
            {next.map(t => (
              <div className="t-row" key={t.key}>
                <div className="t-locked"><NerdSprite costume={t.costume} tint={t.tint} size={44} crop="head" /></div>
                <div className="t-row-main"><b>{t.label}</b> <span className="t-kind">{t.kind}</span><em>{t.how}</em>
                  <div className="bar"><i style={{ width: `${Math.min(100, Math.round(100 * t.progress / t.goal))}%`, background: t.tint }} /></div></div>
                <span className="t-count">{t.progress.toLocaleString()}/{t.goal.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
