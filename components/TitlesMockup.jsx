'use client'

import { useState } from 'react'
import NerdAvatar from './NerdAvatar'

// MOCKUP with sample data: earnable titles + the NerdCred mascot dressed per title.
const EARNED = [
  { id: 'lvl', kind: 'Level', name: 'Grand Nerd', costume: 'nerd', tint: '#2f80d1', how: 'Reached level 30' },
  { id: 'fantasy', kind: 'Genre', name: 'Nerd Wizard', costume: 'wizard', tint: '#8e5cf0', how: 'Fantasy is 61% of your playtime and 400+ fantasy achievements' },
  { id: 'scifi', kind: 'Genre', name: 'Space Nerd', costume: 'space', tint: '#1fae8b', how: '250+ achievements in sci-fi games' },
  { id: 'series', kind: 'Series', name: 'Mega Man Completionist', costume: 'crown', tint: '#3d8bff', how: '100% in all 11 Mega Man games you own' },
  { id: 'rare', kind: 'Rarity', name: 'Rare Hunter', costume: 'detective', tint: '#b5874f', how: '10 achievements fewer than 1% of players have' },
  { id: 'game', kind: 'Game', name: 'Hollow Knight Master', costume: 'knight', tint: '#9aa3b5', how: 'Every achievement in Hollow Knight' },
]
const NEXT = [
  { name: 'Racing Nerd', costume: 'racer', tint: '#e84545', kind: 'Genre', progress: 3, goal: 5, how: 'Finish 5 racing games to 100%' },
  { name: 'Sports Nerd', costume: 'sports', tint: '#2bb673', kind: 'Genre', progress: 120, goal: 250, how: '250 achievements in sports games' },
  { name: 'The Elder Scrolls Completionist', costume: 'crown', tint: '#c9a23a', kind: 'Series', progress: 2, goal: 3, how: '100% in every Elder Scrolls game you own' },
  { name: 'Mythic Nerd', costume: 'nerd', tint: '#ffcf3f', kind: 'Level', progress: 33640, goal: 60840, how: 'Reach level 40' },
]
const RULES = [
  ['Level', 'nerd', '#2f80d1', 'Newbie → Mythic Nerd as your cred grows. Everyone has one.'],
  ['Genre', 'wizard', '#8e5cf0', 'From the genres you play most: Nerd Wizard (fantasy), Space Nerd (sci-fi), Racing Nerd, Sports Nerd, Detective Nerd (mystery), Nerd Knight (action/souls)… about 25 in all, given out automatically.'],
  ['Series', 'crown', '#3d8bff', '"<Series> Completionist" for 100% in every game of a series you own. Works for any series, no hand-made list.'],
  ['Game', 'knight', '#9aa3b5', '"<Game> Master" for every achievement in a game. The art follows the game’s genre.'],
  ['Rarity', 'detective', '#b5874f', 'Rare Hunter, Ultra-Rare Hunter… for achievements almost nobody has.'],
]

export default function TitlesMockup() {
  const [equipped, setEquipped] = useState(EARNED[1])
  return (
    <div className="titles">
      <div className="mock-banner">Mockup · sample data · nothing here is saved</div>

      <section className="card t-profile">
        <NerdAvatar costume={equipped.costume} tint={equipped.tint} size={132} />
        <div>
          <div className="t-name">Dan</div>
          <div className="t-title" style={{ color: equipped.tint }}>{equipped.name}</div>
          <div className="t-meta">Level 33 · 41,212 cred · {EARNED.length} titles earned</div>
          <p className="muted small">Your title and nerd show next to your name on leaderboards, your profile and share cards.</p>
        </div>
      </section>

      <section className="card">
        <h3>Your titles <span>Tap one to wear it</span></h3>
        <div className="t-grid">
          {EARNED.map(t => (
            <button key={t.id} type="button" className={`t-card${equipped.id === t.id ? ' on' : ''}`} style={{ '--t': t.tint }} onClick={() => setEquipped(t)}>
              <NerdAvatar costume={t.costume} tint={t.tint} size={76} />
              <span className="t-kind">{t.kind}</span>
              <b>{t.name}</b>
              <em>{t.how}</em>
              {equipped.id === t.id && <i className="t-worn">Wearing</i>}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Almost there <span>Titles you’re closest to</span></h3>
        <div className="t-next">
          {NEXT.map(t => (
            <div className="t-row" key={t.name}>
              <div className="t-locked"><NerdAvatar costume={t.costume} tint={t.tint} size={52} /></div>
              <div className="t-row-main">
                <b>{t.name}</b> <span className="t-kind">{t.kind}</span>
                <em>{t.how}</em>
                <div className="bar"><i style={{ width: `${Math.round(100 * t.progress / t.goal)}%`, background: t.tint }} /></div>
              </div>
              <span className="t-count">{t.progress.toLocaleString()}/{t.goal.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>How titles are given out <span>All automatic: no hand-made list</span></h3>
        <div className="t-rules">
          {RULES.map(([kind, costume, tint, text]) => (
            <div className="t-rule" key={kind}>
              <NerdAvatar costume={costume} tint={tint} size={44} />
              <div><b>{kind}</b><p>{text}</p></div>
            </div>
          ))}
        </div>
        <p className="muted small">The mascot is NerdCred’s own original pixel nerd. Costumes are genre archetypes, never real characters, so every series and game gets art without anyone drawing it.</p>
      </section>
    </div>
  )
}
