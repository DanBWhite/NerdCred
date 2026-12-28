'use client'

import { useState } from 'react'
import UserAvatar from './UserAvatar'
import { TrophyIcon } from './Icons'

async function save(body) {
  const r = await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Couldn’t save')
}

// Wear an earned title; pick a profile picture from your unlocked achievement icons.
export default function ProfilePicker({ name, initial, earned, next, icons, afterCard = null }) {
  const [title, setTitle] = useState(initial.titleKey)
  const [avatar, setAvatar] = useState(initial.avatar)          // { type: 'icon', icon, id } | null
  const [msg, setMsg] = useState(null)
  const wearing = earned.find(t => t.key === title)

  const pickTitle = async t => { const prev = title; setTitle(t.key); setMsg(null); try { await save({ title: t.key }); setMsg(`Now wearing “${t.label}”`) } catch (e) { setTitle(prev); setMsg(e.message) } }
  const pickIcon = async a => { const prev = avatar; setAvatar({ type: 'icon', icon: a.icon, id: a.id }); setMsg(null); try { await save({ avatar: { type: 'icon', achievementId: a.id } }); setMsg('Picture updated') } catch (e) { setAvatar(prev); setMsg(e.message) } }

  return (
    <div className="profile-picker">
      <section className="card pp-preview">
        <div className="pp-avatar">
          <UserAvatar user={{ display_name: name, avatar_icon: avatar?.icon }} size={96} />
        </div>
        <div>
          <div className="pp-name">{name}</div>
          <div className="pp-title" style={{ color: wearing?.tint }}>{wearing ? wearing.label : 'No title yet. Pick one below.'}</div>
          <p className="muted small">Your title and picture show on your dashboard, in the menu and on leaderboards.</p>
          {msg && <p className="pp-msg">{msg}</p>}
        </div>
      </section>
      {afterCard /* e.g. "Link your first platform" for members with nothing linked */}

      <section className="card">
        <h3>Your titles <span>Tap one to wear it</span></h3>
        {earned.length === 0 ? <p className="empty">Earn cred to unlock your first title.</p> : (
          <div className="t-grid">
            {earned.map(t => (
              <button key={t.key} type="button" data-track="title: wear" className={`t-card${title === t.key ? ' on' : ''}`} style={{ '--t': t.tint }} onClick={() => pickTitle(t)}>
                <span className="t-badge" style={{ color: t.tint }}><TrophyIcon size={30} /></span>
                <span className="t-kind">{t.kind}</span><b>{t.label}</b><em>{t.how}</em>
                {title === t.key && <i className="t-worn">Wearing</i>}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h3>Profile picture <span>Any achievement you’ve unlocked, rarest first</span></h3>
        {icons.length === 0 ? <p className="empty">Unlock achievements to use one as your picture.</p> : (
          <>
            <div className="icons">
              {icons.map(a => (
                <button key={a.id} type="button" data-track="picture: icon" title={`${a.name} · ${a.game}`} className={`icon-pick${avatar?.type === 'icon' && avatar.id === a.id ? ' on' : ''}`} onClick={() => pickIcon(a)}>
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
                <div className="t-locked" style={{ color: t.tint }}><TrophyIcon size={22} /></div>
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
