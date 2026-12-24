import CredCard from './CredCard'
import { TrophyIcon, TagIcon, StarIcon, GamepadIcon, RankIcon } from './Icons'

// First visit, signed out: one screen. The hook ("all your games, one score"), one button, a sample cred card
// as the picture, and four tiny tiles for what you unlock. No paragraphs.
const SAMPLE = {
  theme: 'neon', user: { display_name: 'You' }, name: 'You', title: 'Trophy Hunter', level: 12, cred: 48210,
  achievements: 1284, games: 96, completions: 14, platinums: 6, founding: false, dayOne: 2,
  pins: [
    { id: 's1', name: 'Platinum: The Last of Us', game: 'The Last of Us Part I', percent: 3.1, icon: null },
    { id: 's2', name: 'Elden Lord', game: 'Elden Ring', percent: 9.8, icon: null },
  ],
}

const TILES = [
  [TrophyIcon, 'Your cred card'],
  [TagIcon, 'Deals on your wish list'],
  [StarIcon, 'Next achievements to chase'],
  [RankIcon, 'Where do you rank?', '#hunters'],
  [GamepadIcon, 'What runs on your handheld'],
]

export default function WelcomeHero({ canSignIn }) {
  const href = canSignIn ? '/api/auth/login' : '#'
  return (
    <section className="welcome">
      <div className="welcome-copy">
        <h1>All your games.<br /><span>One score.</span></h1>
        <p>Steam, PlayStation and more, in one place.</p>
        <a className="btn-primary welcome-cta" href={href} data-track="welcome: link">Link Steam or PlayStation</a>
        <a className="welcome-browse" href="/explore">or just browse games →</a>
        <ul className="welcome-tiles">
          {TILES.map(([Icon, label, link]) => <li key={label}>{link
            ? <a href={link}><Icon size={20} /><span>{label}</span></a>
            : <><Icon size={20} /><span>{label}</span></>}</li>)}
        </ul>
      </div>
      <div className="welcome-card" aria-label="Example cred card"><CredCard card={SAMPLE} /></div>
    </section>
  )
}
