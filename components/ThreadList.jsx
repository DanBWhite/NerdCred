const ago = d => {
  const s = (Date.now() - new Date(d)) / 1000
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  return `${Math.round(s / 86400)}d ago`
}
export default function ThreadList({ threads, empty }) {
  if (!threads.length) return <p className="empty">{empty}</p>
  return (
    <ul className="threads">
      {threads.map(t => (
        <li key={t.id}>
          <a href={`/community/t/${t.id}`}>
            <b>{t.title}</b>
            <span>by {t.author} · {t.posts} post{t.posts === 1 ? '' : 's'} · {ago(t.last_post_at)}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
export { ago }
