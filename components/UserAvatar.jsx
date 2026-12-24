// A member's picture: the achievement icon they picked, or their initial.
export default function UserAvatar({ user, size = 36 }) {
  if (user?.avatar_icon) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="uavatar" src={user.avatar_icon} alt="" width={size} height={size} style={{ width: size, height: size }} />
  }
  const initial = (user?.display_name || user?.email || '?').trim()[0]?.toUpperCase() || '?'
  return <span className="uavatar initial" style={{ width: size, height: size, fontSize: size * 0.42 }}>{initial}</span>
}
