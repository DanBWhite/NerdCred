# Follow-ups

Things we've decided to come back to. Newest first within each category.


## Launch: do these first (ranked Dec 31 2026)
1. **Google Search Console (you, ~10 min):** add nerdcred.app (verify with a DNS record in Cloudflare), then submit https://nerdcred.app/sitemap.xml. Without it Google may take weeks to notice the ~10,200 pages.
2. **Affiliate applications (you):** Green Man Gaming and Fanatical first (fit the Deals page, no sales quota). Then wire their IDs into the store links. Amazon Associates later, once there's real traffic (three sales in 180 days or the account closes).
3. **Start promoting (you):** Reddit posts (r/Trophies, r/RetroHandhelds and similar) and the creator messages from the outreach sheet. Lead with the solo-useful parts: Deals, Easiest platinums, handheld pages.
4. **"Buy the dev a coffee" button:** Ko-fi or a Stripe Payment Link (customer picks the amount), in the footer and About page.
5. **AdSense:** waiting on Google's review. When approved, create one Display ad unit and save its number as `/nerdcred/adsense-slot`; keep Auto ads off.
6. **Rotate the IGDB client secret (you):** it was pasted in chat once (see Store prices & affiliates).
7. **Platinum pages' year:** "(2026)" only changes when the server restarts; make it update by itself.

## Fast follow
Next up once NerdCred is making money or getting popular. No new spending until then.
- **Ask EmuReady for a partner API key (you)** (2026-12-23). Retro Corner uses EmuReady's public read-only API (kept under 100 requests / 3 minutes). Their docs say API access is for approved partners; contact them for a key, tell them how NerdCred credits and links EmuReady, then save the key as SecureString `/nerdcred/emuready-api-key` and send it as `x-api-key`.
- **Ask GameNative about their compatibility ratings** (2026-12-23). Their per-game, per-GPU ratings (gamenative.app/compatibility) have no public API or reuse terms; ask the developer (open source, Discord) for permission/an API so game pages can show them.
- **Get the IsThereAnyDeal API key (you)** (moved here from your phone reminders, 2026-12-21). Free: make an account on isthereanydeal.com, register an app in their developer section, then save the key in AWS Parameter Store as SecureString `/nerdcred/itad-api-key` (never paste it in chat). One key unlocks GOG deals, prices across ~30 stores, all-time lows, and **Deal history** below.
- **Deal history on game pages** (waits on that key). A collapsed "Deal history" box: tap to open a price graph from IsThereAnyDeal's history API (asked when opened, nothing stored on our side). Ranges like the Amazon price trackers: 1M, 3M, 6M, 1Y, All, opening on 3M.
- **Wish list sale alert emails**: email members when a game on their wish list goes on sale. Members turn it on from a small "Get alerts" button on the wish list page; tapping it opens a pop-up with short instructions (confirm your email, choose how often, how to turn it off). Sending would use Amazon SES (pennies per thousand emails) plus an unsubscribe link in every email.

## AI
- **AI-powered recommendations** (deferred 2026-12-18). Use an LLM to suggest what to play or chase next from a member's library, franchises and play style. For now, recommendations come from database queries only (see `lib/dashboard.js` → recommendations).

## Deals: more stores
Steam, PlayStation and Xbox are live (Dec 2026). Still to add or improve:
- **PlayStation extras**: sale badges in Platinums to chase; sale end dates; other regions. If Sony changes the endpoint or the persisted-query hash, the nightly log shows "PlayStation Store deals: 0 (…)".
- **Nintendo**: no official feed; look for a licensed source before adding.
- **GOG**: covered by IsThereAnyDeal (free key). Also gives **all-time lows** for every PC store, for an "All-time low" row on Deals.

## Ads (waiting on you)
Slots are built: desktop right rail + footer, phones one in-page box + footer. Open nerdcred.app/ads/preview to see grey boxes in each spot; /ads/preview?off=1 hides them.
1. Sign up at adsense.google.com, add nerdcred.app. AdSense gives you a publisher ID (`ca-pub-…`).
2. In AdSense → Ads → By ad unit, create one **Display ad** (responsive) and copy its ad unit ID (digits).
3. In AWS Parameter Store (String, not secret): `/nerdcred/adsense-client` = publisher ID, `/nerdcred/adsense-slot` = ad unit ID. Re-run "Deploy NerdCred".
4. Google reviews the site (days to a couple of weeks). In AdSense, block sensitive categories and keep auto ads OFF so only our slots show.
5. Never click your own ads.

## Store prices & affiliates
- **Rotate the IGDB client secret (you)**: it was pasted in chat once. Twitch console → New Secret → update `/nerdcred/igdb-client-secret` → redeploy.
- **Migrate game metadata from Steam to IGDB**: mostly done (search, game info for members' games, For you, franchises, Trending). Still on Steam on purpose: achievements, prices/deals, Metacritic (Steam's copy of it), "Can you get these?" (Steam's global unlock %), and the Multiplayer / Single-player / Indie rows (they show Steam prices). Could move those three rows to IGDB game modes once the query is checked against live data.
- **Explore: critic scores beyond Steam** (optional): OpenCritic's official API (small free tier) for PlayStation/Xbox/Nintendo exclusives. Metacritic has no API and its terms forbid scraping.
- **IGDB partnership before affiliates** (waiting on you): before turning on affiliate links, email partner@igdb.com (from hello@nerdcred.app) describing NerdCred and the affiliate links; wait for their OK; keep the "IGDB.com" credit visible.
- **Affiliate links** (deferred 2026-12-18). Apply to Humble, Fanatical, Green Man Gaming, Epic Support-A-Creator, Amazon Associates (console copies). Once approved, add the IDs in `storeLinks()` in `lib/store.js` and a "we may earn a commission" note on the game page. Affiliate IDs aren't secret.
- **IsThereAnyDeal prices** (needs a free API key → save as SecureString `/nerdcred/itad-api-key`). Adds prices across ~30 stores and the historical low, for a real "% off vs market" on the game page. Today only Steam's own price and sale % are shown.

## Platforms
Live: Steam, PlayStation, Xbox, RetroAchievements (Dec 2026). Apple Game Center, Google Play Games and Epic are off the list: none lets a website read a player's achievements.
- **GOG** (shows "Coming soon"): no official API; only GOG Galaxy's private sign-in, which sends people to a GOG page, so members would copy a code from the address bar back to NerdCred. Parked until someone can test with a GOG Galaxy account.
- **Xbox**: if more members join than ~150 requests/hour covers, OpenXBL's paid tier is $35 per 3 months for 5,000/hour (no spending until NerdCred is popular). Longer term, Microsoft's official Xbox sign-in needs enrolment in an Xbox developer program.
- **PlayStation token**: renew about every 2 months (saved 2026-12-19). The NerdCred PSN account must have finished its PlayStation Network setup, or lookups fail with "Needs to upgrade for PSN access".
- **PlayStation verify**: consider a friend-request based verify as an alternative to the About me code.

## Product
- **Member tips** for achievements: members write tips, others upvote, good tips earn cred. Long-term guide content of our own (like TrueAchievements).
- **YouTube API key** (needs action): Google Cloud console → new project → enable "YouTube Data API v3" → Credentials → API key (restrict it to that API) → save as SecureString `/nerdcred/youtube-api-key` → redeploy.
- Books and movies categories (the nav already shows them as "soon")
- Franchise creds: earn a badge for finishing a whole series (series are detected by name today; IGDB would make them exact)
- Discord bot
- Marketing plan from the research session (communities, share loops, 30-day plan)

## Housekeeping
- Update the pinned server image about monthly (see ops.md, "Updating the server image").
- Legal review of the privacy policy
- Delete the orphaned 10 GB EBS volume `vol-0d13c971c6c7a2d55` (unattached, tagged nerdcred-db-data, from the first failed data-stack attempt; the live database is on `vol-0f61a76cd23f611df`), and check for leftover Cognito pools
- Remove the legacy sample-data routes `/api/recommendations` and `/api/trending` and `lib/data.js` once nothing uses them

## Test friend "Rayden" (Dec 2026)
- The code is live and Rayden's `users` row exists (mirroring the admin). Still to do when the owner is ready: create a Cognito user for Rayden with the owner's email plus "+rayden" (Cognito emails a temporary password; nothing stored by us), put its `cognito_sub` on Rayden's row, then test friends, Compare with me and the public profile.

## Code review (Dec 2026)
Suggestions from the cleanup PR that would change behaviour, so they weren't made there:
- **One title normaliser.** Four versions match game names slightly differently: `normName` (igdb.js, drops apostrophes: "assassins"), `normTitle` (compat.js, turns them into spaces: "assassin s"), a private `norm` in series.js (keeps ™-stripping only), and `seriesKey` (recommend.js). The same game can match in one place and not another. Pick one and use it everywhere (changes some matches).
- **Game page loads its data twice.** `generateMetadata` and the page each call `gamePage()` (and `igdbGame()` for IGDB pages). Wrap them in React's `cache()` per request, or build the title from a lighter query.
- **Retro Corner reads all of `steam_store`** on every visit (`popularityFor` in retro.js) to match names in JS; its IGDB chunks also run one after another. Match in SQL (a normalised-name column or index) and run the chunks a few at a time within IGDB's 4 requests/second.
- **Ties come back in any order.** Trending achievements (`ORDER BY hunters DESC, global_percent`) and the dashboard's recent unlocks have no final tie-breaker, so equal rows can swap between loads. Add `, a.id` (or the name) as the last sort key.
- **`JSON.parse` without a guard** in gamepage.js (`trophy_groups`) and library.js (`stats`): a bad value would throw and break the page. Use `fromJsonb` from db.js.
- **Legacy routes** `/api/recommendations` and `/api/trending` still serve sample data nobody reads (see Housekeeping); removing them changes public routes, so it was left out.
- **Test harness:** test2, test13, test14, test32, test35 and test41 fail on `main` too (they test removed pages/modules or old wording). Delete or update them so a red run means something.

## PlayStation trophy data for games no member owns (Dec 2026)
- Sony only returns trophy earned rates for games on the syncing account (tested: title trophy lists come back for any game but without percentages; the npTitleId lookup is empty for unplayed games; the apps lookup returns 503). So Platinums to chase grows with PlayStation members' syncs.
- **To do (owner):** email Exophase and PlayStationTrophies.org asking for permission or a data feed (drafts written Dec 24). No scraping without a yes.

## Creator outreach (Dec 2026)
- **Send the creator messages (you):** the platforms are in and your name is Nerd Prime, so this is ready. The list of 50 trophy hunters on X (profile, tier, a personal opening line, the full message, Status) is in the "NerdCred creator outreach" sheet among your artifacts. Send by hand from your own X account, a few a day. Only PlatinumBro lists a business email. Check the Notes column (brand risk, possible competitors).

## PlayStation catalogue (Dec 2026)
- PlayStation-only games that IGDB doesn't return can't be searched yet: search could add catalogue names as results (they'd need a page: an IGDB lookup by name, or a simple store-only page).
- Matching is by name only (`normTitle`), so editions with very different names on Steam and PlayStation miss. A small alias table, or IGDB's PlayStation Store ids, would fix those.
- The catalogue has no add-ons (we skip them). The DLC drop-down still shows only add-ons on sale.

## Xbox Store (Dec 2026)
- Xbox-only games open the Xbox Store from Deals (no NerdCred page for them yet unless a member owns the game).
- No critic scores or genres for Xbox-only deals, so they skip Critics' picks and the genre filter.
- Game Pass is a yes/no flag (console or PC). Showing which tier (Ultimate, PC, Standard) and "leaving soon" would need the other Game Pass lists.
- Wish-list hearts are still Steam only.

## Logo (Dec 2026)
- Seasonal "Cred": keep "Nerd" fixed and dress "Cred" for big releases (inspired by the game, never its real logo), with the plain neon version as the default.

## Wish list (Dec 29 2026)
- **Shareable wish list for gift ideas:** a public link to your wish list (like the card link), so friends and family can see what you want and where it's cheapest right now. Opt-in, with a "Share my wish list" switch; private by default. Show each game's best current price across Steam / PlayStation / Xbox and a buy link; maybe a link preview picture like the card. Needs PlayStation and Xbox hearts first (wish list is Steam-only today).

## Physical game deals and affiliates (Dec 31 2026)
- **Best Buy (you):** free official developer API (developer.bestbuy.com): new physical games for PS5, PS4, Xbox, Switch with sale and regular prices. Make a free account, save the key as SecureString `/nerdcred/bestbuy-api-key`, then Deals gets physical deals (a disc icon on the tile). Affiliate commission is a separate application to Best Buy's affiliate program.
- **Walmart (you):** apply to the Walmart affiliate program. Its product API is for approved affiliates, so physical Walmart deals wait on approval.
- **Amazon (you):** apply to Amazon Associates. Its product price API only opens after a few qualifying sales, so start with plain affiliate links, then add prices.

## Retro game prices (Dec 31 2026)
- **eBay prices on retro game pages (chosen):** show "from $X on eBay", the cheapest current Buy It Now listing for the title + system, using eBay's free Browse API (5,000 calls/day; active listings only, no sold prices). Needs: a free eBay Developers Program account, production access for the Buy APIs (eBay approves it), and the app's client ID and secret saved in Parameter Store (SecureString). Cache each game's price in our database for a day. PriceCharting (about $49/month) was passed over for now.
