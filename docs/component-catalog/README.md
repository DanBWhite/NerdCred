# NerdCred component catalog

One entry per piece of the app: **key features**, **what it queries** (database tables/views and outside APIs), and **how it's structured**. Update the matching entry in every PR that changes a piece (see [CLAUDE.md](../../CLAUDE.md)).

| Area | File | Covers |
|---|---|---|
| **Features** | [FEATURES.md](FEATURES.md) | Every feature in plain words: what it does, its rules and limits, and what admins can control |
| Pages | [pages.md](pages.md) | Everything under `app/` that renders HTML |
| API routes | [api-routes.md](api-routes.md) | Everything under `app/api/` |
| UI components | [components.md](components.md) | `components/*.jsx` |
| Server modules | [lib.md](lib.md) | `lib/*.js`: auth, platforms, scoring, queries |
| Database | [database.md](database.md) | Tables, views, functions, migrations |
| Jobs, deploys & infra | [ops.md](ops.md) | Nightly jobs, GitHub Actions, scripts, AWS stacks |

## How a request flows

```
Browser ─▶ Cloudflare ─▶ Tunnel ─▶ Next.js (pm2, port 3000)
                                    ├─ Server pages (app/**/page.js) ─▶ lib/* ─▶ Postgres
                                    ├─ API routes (app/api/**)       ─▶ lib/* ─▶ Postgres / Steam / PlayStation / Cognito
                                    └─ Client components (fetch API routes for live bits: leaderboard, sync, PSN link)
systemd timer (nightly) ─▶ POST /api/jobs/steam-refresh ─▶ lib/jobs.js
```

## Glossary
- **Cred**: points per unlock. `10 + round((100 − global %) × 0.9)` per achievement (global % defaults to 50 when unknown), plus **100** per game at 100%.
- **Level**: `floor(sqrt(cred / 40)) + 1`. Titles (all end in Nerd): Newbie Nerd 1–4, Apprentice Nerd 5–9, Adept Nerd 10–14, Loremaster Nerd 15–19, Expert Nerd 20–24, Arch Nerd 25–29, Grand Nerd 30–39, Mythic Nerd 40+.
- **Member**: a signed-in user (`users.cognito_sub IS NOT NULL`). Only members appear on boards.
- **Founding Hunter**: first 100 members (`FOUNDING_LIMIT`).
- **Global boards** unlock at 50 members (`MEMBERS_FOR_GLOBAL_BOARD`).
