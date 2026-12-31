import CredCard from './CredCard'
import PlatformLogo from './PlatformLogo'
import { TrophyIcon, TagIcon, StarIcon, GamepadIcon, RankIcon, CompassIcon } from './Icons'

// First visit, signed out: one screen. The hook ("all your games, one score"), one button, a sample cred card
// as the picture, and four tiny tiles for what you unlock. No paragraphs.
const SAMPLE = {
  theme: 'neon', user: { display_name: 'You', avatar_icon: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1672970/capsule_sm_120.jpg' }, name: 'You', title: 'Trophy Hunter', level: 12, cred: 48210,
  achievements: 1284, games: 96, completions: 14, platinums: 6, founding: false, dayOne: 2,
  pins: [
    { id: 's1', name: 'Platinum: The Last of Us', game: 'The Last of Us Part I', percent: 3.1, icon: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1888930/capsule_sm_120.jpg' },
    { id: 's2', name: 'Elden Lord', game: 'Elden Ring', percent: 9.8, icon: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/capsule_sm_120.jpg' },
  ],
}

const PLATFORMS = [['steam', '#c7d5e0', 'Steam'], ['playstation', '#0070d1', 'PlayStation'], ['xbox', '#107c10', 'Xbox'], ['retro', '#f5b335', 'RetroAchievements']]

const TILES = [
  [TrophyIcon, 'Your cred card'],
  [TagIcon, 'Deals on your wish list'],
  [StarIcon, 'Next achievements to chase'],
  [RankIcon, 'Where do you rank?', '#hunters'],
  [GamepadIcon, 'What runs on your handheld'],
  [CompassIcon, 'Trending games', '#trending'],
]

export default function WelcomeHero({ canSignIn }) {
  const href = canSignIn ? '/api/auth/login' : '#'
  return (
    <section className="welcome">
      <div className="welcome-copy">
        <h1>All your games.<br /><span>One score.</span></h1>
        <p>Steam, PlayStation, Xbox and RetroAchievements, in one place.</p>
        <a className="btn-primary welcome-cta" href={href} data-track="welcome: link">Link a platform</a>
        <a className="welcome-browse" href="/explore">or just browse games →</a>
        <ul className="welcome-tiles">
          {TILES.map(([Icon, label, link]) => <li key={label}>{link
            ? <a href={link}><Icon size={20} /><span>{label}</span></a>
            : <><Icon size={20} /><span>{label}</span></>}</li>)}
          <li className="welcome-plats"><span>Achievements from</span>{PLATFORMS.map(([id, color, name]) => <PlatformLogo key={id} id={id} color={color} linked size={20} title={name} />)}<span className="welcome-more">+ more</span></li>
        </ul>
      </div>
      <div className="welcome-card" aria-label="Example cred card"><CredCard card={SAMPLE} /></div>
    </section>
  )
}
