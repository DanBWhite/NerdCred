import NerdSprite from './NerdSprite'

// A member's avatar: their chosen achievement icon, their dressed-up nerd, or their initial.
export default function UserAvatar({ user, size = 36 }) {
  if (user?.avatar_icon) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="uavatar" src={user.avatar_icon} alt="" width={size} height={size} style={{ width: size, height: size }} />
  }
  if (user?.avatar_costume) {
    return <span className="uavatar sprite" style={{ width: size, height: size }}><NerdSprite costume={user.avatar_costume} tint={user.avatar_tint || '#2f80d1'} size={size} crop="head" /></span>
  }
  const initial = (user?.display_name || user?.email || '?').trim()[0]?.toUpperCase() || '?'
  return <span className="uavatar initial" style={{ width: size, height: size, fontSize: size * 0.42 }}>{initial}</span>
}
