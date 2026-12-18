# Follow-ups

Things we've decided to come back to. Newest first within each category.

## AI
- **AI-powered recommendations** (deferred 2026-12-18). Use an LLM to suggest what to play or chase next from a member's library, franchises and play style. For now, recommendations come from database queries only (see `lib/dashboard.js` → recommendations).

## Platforms
- Xbox (via OpenXBL or the official Xbox APIs)
- GOG
- PlayStation: move out of Beta once linking and syncing have run reliably for a while; consider a friend-request based verify as an alternative to the About me code.

## Product
- Books and movies categories (the nav already shows them as "soon")
- Franchise creds backed by real data (currently sample)
- Shareable cred cards (image for social posts)
- Discord bot
- Marketing plan from the research session (communities, share loops, 30-day plan)

## Housekeeping
- Legal review of the privacy policy
- Check for an orphaned EBS volume / Cognito pools from the first failed data-stack attempt
- Remove the legacy sample-data routes `/api/recommendations` and `/api/trending` and `lib/data.js` once nothing uses them
