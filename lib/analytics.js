import { query } from './db'

// First-party analytics and error log for the admin dashboard. No third parties, no cookies:
// the browser keeps a random visitor id in localStorage so we can count unique visitors.

const KINDS = new Set(['view', 'click'])
const clip = (v, n) => (v == null ? null : String(v).slice(0, n))

export async function recordEvent({ kind, path, target, visitor, userId }) {
  if (!KINDS.has(kind)) return
  await query('INSERT INTO events (kind, path, target, visitor, user_id) VALUES ($1, $2, $3, $4, $5)',
    [kind, clip(path, 300), clip(target, 120), clip(visitor, 40), userId || null])
}

export async function recordError({ source, message, stack, path }) {
  if (!message) return
  // don't flood the log with the same error: one row per message per minute
  const { rows } = await query(`SELECT 1 FROM error_log WHERE message = $1 AND at > now() - interval '1 minute' LIMIT 1`, [clip(message, 500)])
  if (rows.length) return
  await query('INSERT INTO error_log (source, message, stack, path) VALUES ($1, $2, $3, $4)',
    [source === 'server' ? 'server' : 'browser', clip(message, 500), clip(stack, 4000), clip(path, 300)])
}

export async function pruneAnalytics() {
  await query(`DELETE FROM events WHERE at < now() - interval '120 days'`)
  await query(`DELETE FROM error_log WHERE at < now() - interval '90 days'`)
}

// ---------- dashboard ----------
export async function overview() {
  const [m, v, e, f] = await Promise.all([
    query(`SELECT count(*) FILTER (WHERE cognito_sub IS NOT NULL) AS members,
                  count(*) FILTER (WHERE cognito_sub IS NOT NULL AND created_at > now() - interval '7 days') AS new7,
                  count(*) FILTER (WHERE banned_at IS NOT NULL) AS banned FROM users`),
    query(`SELECT count(DISTINCT visitor) FILTER (WHERE at > date_trunc('day', now())) AS visitors_today,
                  count(*) FILTER (WHERE kind = 'view' AND at > date_trunc('day', now())) AS views_today,
                  count(DISTINCT visitor) FILTER (WHERE at > now() - interval '7 days') AS visitors7,
                  count(*) FILTER (WHERE kind = 'view' AND at > now() - interval '7 days') AS views7
           FROM events WHERE at > now() - interval '7 days'`),
    query(`SELECT count(*) AS n FROM error_log WHERE at > now() - interval '24 hours'`),
    query(`SELECT count(*) FILTER (WHERE hidden) AS hidden,
                  count(*) FILTER (WHERE NOT hidden AND EXISTS (SELECT 1 FROM forum_reports r WHERE r.post_id = p.id)) AS reported
           FROM forum_posts p`),
  ])
  const n = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, Number(x)]))
  return { ...n(m.rows[0]), ...n(v.rows[0]), errors24: Number(e.rows[0].n), ...n(f.rows[0]) }
}

// Daily (last 30 days) or weekly (last 12 weeks) visitors + views, zero-filled
export async function traffic(range = 'day') {
  const week = range === 'week'
  const { rows } = await query(
    `WITH buckets AS (
       SELECT generate_series(date_trunc($1, now()) - ($2::int - 1) * ('1 ' || $1)::interval, date_trunc($1, now()), ('1 ' || $1)::interval) AS b
     )
     SELECT b.b AS bucket, count(DISTINCT e.visitor) AS visitors, count(e.id) FILTER (WHERE e.kind = 'view') AS views
     FROM buckets b LEFT JOIN events e ON date_trunc($1, e.at) = b.b
     GROUP BY b.b ORDER BY b.b`, [week ? 'week' : 'day', week ? 12 : 30])
  return rows.map(r => ({ bucket: r.bucket, visitors: Number(r.visitors), views: Number(r.views) }))
}

// Your traffic vs everyone else's, for a sense of scale. "You" = admins and their test accounts (mirrors), plus any
// browser that was ever signed in as one of them (so your signed-out QA visits count as yours too).
const STAFF_VISITORS = `SELECT DISTINCT e2.visitor FROM events e2 JOIN users u ON u.id = e2.user_id
  WHERE (u.is_admin OR u.role = 'admin' OR u.mirror_of IS NOT NULL) AND e2.visitor IS NOT NULL AND e2.visitor <> ''`
export async function trafficSplit(days = 30) {
  const { rows } = await query(
    `WITH staff AS (${STAFF_VISITORS}),
     days AS (SELECT generate_series(date_trunc('day', now()) - ($1::int - 1) * interval '1 day', date_trunc('day', now()), interval '1 day') AS d),
     ev AS (SELECT e.*, (e.visitor IN (SELECT visitor FROM staff)) AS mine FROM events e
            WHERE e.kind = 'view' AND e.at > now() - make_interval(days => $1))
     SELECT d.d AS day,
            count(ev.id) FILTER (WHERE ev.mine) AS my_views, count(DISTINCT ev.visitor) FILTER (WHERE ev.mine) AS my_browsers,
            count(ev.id) FILTER (WHERE NOT ev.mine) AS other_views, count(DISTINCT ev.visitor) FILTER (WHERE NOT ev.mine) AS other_visitors
     FROM days d LEFT JOIN ev ON date_trunc('day', ev.at) = d.d GROUP BY d.d ORDER BY d.d`, [days])
  const list = rows.map(r => ({ day: r.day, myViews: Number(r.my_views), myBrowsers: Number(r.my_browsers), otherViews: Number(r.other_views), otherVisitors: Number(r.other_visitors) }))
  const active = list.filter(r => r.myViews > 0)
  const sum = k => list.reduce((t, r) => t + r[k], 0)
  const otherVisitorDays = sum('otherVisitors')
  return {
    days: list,
    my: { views: sum('myViews'), activeDays: active.length, perActiveDay: active.length ? Math.round(sum('myViews') / active.length) : 0 },
    others: { views: sum('otherViews'), visitorDays: otherVisitorDays, perVisitorDay: otherVisitorDays ? Math.round((sum('otherViews') / otherVisitorDays) * 10) / 10 : 0 },
  }
}

export async function topGames(days = 7) {
  const { rows } = await query(
    `SELECT split_part(e.path, '/', 3) AS platform, split_part(e.path, '/', 4) AS external_id, count(*) AS views,
            count(DISTINCT e.visitor) AS visitors
     FROM events e WHERE e.kind = 'view' AND e.path LIKE '/game/%' AND e.at > now() - make_interval(days => $1)
     GROUP BY 1, 2 ORDER BY views DESC LIMIT 10`, [days])
  if (!rows.length) return []
  const names = await query(
    `SELECT g.platform, g.external_id, g.name FROM games g
     WHERE (g.platform, g.external_id) IN (SELECT * FROM unnest($1::text[], $2::text[]))`,
    [rows.map(r => r.platform), rows.map(r => decodeURIComponent(r.external_id))])
  const name = new Map(names.rows.map(r => [`${r.platform}:${r.external_id}`, r.name]))
  return rows.map(r => ({ ...r, views: Number(r.views), visitors: Number(r.visitors),
    name: name.get(`${r.platform}:${decodeURIComponent(r.external_id)}`) || `${r.platform} ${r.external_id}`,
    href: `/game/${r.platform}/${r.external_id}` }))
}

export async function topClicks(days = 7) {
  const { rows } = await query(
    `SELECT target, count(*) AS clicks, count(DISTINCT visitor) AS visitors FROM events
     WHERE kind = 'click' AND target IS NOT NULL AND at > now() - make_interval(days => $1)
     GROUP BY target ORDER BY clicks DESC LIMIT 12`, [days])
  return rows.map(r => ({ ...r, clicks: Number(r.clicks), visitors: Number(r.visitors) }))
}

export async function topPages(days = 7) {
  const { rows } = await query(
    `SELECT regexp_replace(path, '/game/[^/]+/[^/]+', '/game/…') AS page, count(*) AS views FROM events
     WHERE kind = 'view' AND at > now() - make_interval(days => $1) GROUP BY 1 ORDER BY views DESC LIMIT 8`, [days])
  return rows.map(r => ({ page: r.page, views: Number(r.views) }))
}

export async function recentErrors(limit = 25) {
  const { rows } = await query(
    `SELECT message, source, max(at) AS last_at, count(*) AS times, (array_agg(path ORDER BY at DESC))[1] AS path,
            (array_agg(stack ORDER BY at DESC))[1] AS stack
     FROM error_log WHERE at > now() - interval '14 days'
     GROUP BY message, source ORDER BY max(at) DESC LIMIT $1`, [limit])
  return rows.map(r => ({ ...r, times: Number(r.times) }))
}

// Alert counts: things that happened since this admin last looked
export async function alerts(userId) {
  const { rows: [r] } = await query(
    `SELECT
       (SELECT count(*) FROM error_log WHERE at > coalesce((SELECT seen_at FROM admin_seen WHERE user_id = $1 AND area = 'errors'), 'epoch')) AS errors,
       (SELECT count(*) FROM forum_posts p WHERE (p.hidden OR EXISTS (SELECT 1 FROM forum_reports r WHERE r.post_id = p.id))
          AND greatest(p.created_at, coalesce((SELECT max(created_at) FROM forum_reports r WHERE r.post_id = p.id), p.created_at))
              > coalesce((SELECT seen_at FROM admin_seen WHERE user_id = $1 AND area = 'flags'), 'epoch')) AS flags,
       (SELECT count(*) FROM forum_posts p WHERE p.hidden) AS hidden`, [userId])
  return { errors: Number(r.errors), flags: Number(r.flags), hidden: Number(r.hidden) }
}

export async function markSeen(userId, area) {
  if (!['errors', 'flags'].includes(area)) return
  await query(`INSERT INTO admin_seen (user_id, area, seen_at) VALUES ($1, $2, now())
               ON CONFLICT (user_id, area) DO UPDATE SET seen_at = now()`, [userId, area])
}

// ---------- members ----------
export async function listMembers({ q = '', limit = 50 } = {}) {
  const { rows } = await query(
    `SELECT u.id, u.display_name, u.email, u.role, u.is_admin AS cognito_admin, u.banned_at, u.ban_reason, u.created_at, u.last_login_at, u.founding,
            coalesce(c.cred, 0) AS cred,
            (SELECT count(*) FROM forum_posts p WHERE p.user_id = u.id) AS posts,
            (SELECT array_agg(platform) FROM linked_accounts la WHERE la.user_id = u.id) AS platforms
     FROM users u LEFT JOIN user_cred c ON c.user_id = u.id
     WHERE u.cognito_sub IS NOT NULL AND ($1 = '' OR u.display_name ILIKE '%' || $1 || '%' OR u.email ILIKE '%' || $1 || '%')
     ORDER BY u.created_at DESC LIMIT $2`, [String(q).slice(0, 60), limit])
  return rows.map(r => ({ ...r, cred: Number(r.cred), posts: Number(r.posts) }))
}

export async function updateMember(actor, userId, { action, role, reason }) {
  if (!actor?.is_admin) return { error: 'Admins only.' }
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return { error: 'Not found.' }
  if (userId === actor.id) return { error: 'You can’t change your own account here.' }
  if (action === 'role') {
    if (!['member', 'moderator', 'admin'].includes(role)) return { error: 'Unknown role.' }
    await query('UPDATE users SET role = $2 WHERE id = $1', [userId, role])
  } else if (action === 'ban') {
    const { rows } = await query('SELECT is_admin FROM users WHERE id = $1', [userId])
    if (rows[0]?.is_admin) return { error: 'Remove them from the Cognito admins group first.' }
    await query('UPDATE users SET banned_at = now(), ban_reason = $2, role = $3 WHERE id = $1', [userId, String(reason || '').slice(0, 300) || null, 'member'])
  } else if (action === 'unban') {
    await query('UPDATE users SET banned_at = NULL, ban_reason = NULL WHERE id = $1', [userId])
  } else return { error: 'Unknown action.' }
  return { ok: true }
}
