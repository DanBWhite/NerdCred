import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import ProfilePicker from '@/components/ProfilePicker'
import PlatformsSection from '@/components/PlatformsSection'
import { currentUser } from '@/lib/users'
import { titlesFor, iconChoices } from '@/lib/titles'
import { query } from '@/lib/db'
import { myPlatforms } from '@/lib/library'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Profile · NerdCred' }

export default async function Profile() {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const [{ earned, next }, icons, { rows: [u] }, platforms] = await Promise.all([
    titlesFor(user.id), iconChoices(user.id),
    query('SELECT title_key, avatar_costume, avatar_tint, avatar_icon FROM users WHERE id = $1', [user.id]),
    myPlatforms(user.id),
  ])
  // one outfit per costume: the base nerd plus every earned title's outfit
  const outfits = [{ costume: 'nerd', tint: '#2f80d1', label: 'Classic' }]
  for (const t of earned) if (!outfits.some(o => o.costume === t.costume)) outfits.push({ costume: t.costume, tint: t.tint, label: t.label })
  const avatar = u.avatar_icon
    ? { type: 'icon', icon: u.avatar_icon, id: icons.find(i => i.icon === u.avatar_icon)?.id }
    : null
  return (
    <MeShell user={user} active="profile" title="Profile" subtitle={`Titles, picture and linked platforms · ${earned.length} title${earned.length === 1 ? '' : 's'} earned`}>
      {/* Nothing linked yet: linking comes first, right under the card. Otherwise Platforms sits at the bottom. */}
      <ProfilePicker name={user.display_name} initial={{ titleKey: u.title_key, avatar }} earned={earned} next={next} icons={icons}
        afterCard={platforms.length === 0 ? <PlatformsSection platforms={platforms} first /> : null} />
      {platforms.length > 0 && <PlatformsSection platforms={platforms} />}
    </MeShell>
  )
}
