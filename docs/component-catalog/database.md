# Database (Postgres)

Migrations live in `lib/schema.js` and run automatically on app start (advisory lock, recorded in `schema_migrations`).

| # | Name | Adds |
|---|---|---|
| 1 | core | `users`, `linked_accounts`, `games`, `achievements`, `user_games`, `user_achievements`; function `achievement_cred(pct)`; views `user_game_progress`, `user_cred` |
| 2 | jobs | `job_runs` (plus discovery tables later removed) |
| 3 | members-only | Removes non-members; drops opt-out tables; adds `users.invite_code`, `users.founding`, `friendships` |
| 4 | playstation link requests | `psn_link_requests(user_id PK, online_id, account_id, avatar_url, code, created_at)` |
| 11 | steam art | `steam_store.header_image` (Steam's real art URL) |
| 12 | profile | `users.title_key`, `users.title_label`, `users.avatar_costume`, `users.avatar_tint`, `users.avatar_icon` |
| 13 | playstation: link without the About me code | `linked_accounts.verified` (default true); `user_cred` view skips achievements and completions from a platform whose link is unverified |
| 14 | playstation: trophy type | `achievements.trophy_type` (platinum/gold/silver/bronze, PlayStation only); clears `games.achievements_synced_at` for PlayStation games so the next sync re-reads trophy lists |
| 15 | playstation: DLC trophy groups | `achievements.trophy_group` ('default' = base game, '001'… = DLC), `games.trophy_groups` jsonb (pack names); `user_game_progress` view counts the base game only; PlayStation games re-read trophy lists on next sync |
| 16 | steam store: release date | `steam_store.release_date` (date) + index on scored games by release date, for Explore's Latest Metacritic scores |
| 17 | linked accounts: platform stats | `linked_accounts.stats` jsonb: PlayStation `{level, progress, tier, earned{platinum,gold,silver,bronze}}`, Steam `{level}`; written by each sync |
| 18 | steam store: developers + categories | `steam_store.developers`, `steam_store.categories` (text[]); marks stored games for a re-read so they fill in |
| 19 | cred card | `users.card_theme` (default 'midnight'), `users.card_pins` uuid[] (up to 3 pinned achievements) |
| 20 | game meta from IGDB | `game_meta` (game_id → igdb_id, developers, genres, themes, modes, series, matched_at), filled nightly by `fillGameMeta` for members' games on every platform |
| 21 | adult flag | `steam_store.adult` boolean (Steam content descriptor 3, Adult Only Sexual Content); filtered out of Deals, Explore, Next up, scores, wish-list sales |
| 22 | adult flag, again | same column with IF NOT EXISTS: live had already recorded id 21 for the reverted `art_covers` migration (#52), so 21 never ran there. Never reuse a migration id, even after a revert. |
| 23 | topic cache | `topic_cache` (key text PK, value jsonb, fetched_at): shared topic-keyed answers from IGDB etc. |
| 24 | Retro Corner | `user_devices` (user_id, device key); `compat_cache` (key, value jsonb, fetched_at): saved compatibility answers |
| 29 | Popularity | `steam_store.reviews` (Steam review count from appdetails) |
| 30 | Xbox | `linked_accounts.secret_enc`: the member's OpenXBL key, encrypted (AES-256-GCM, lib/xbox.js) |
| 31 | PlayStation deals | `ps_store_offers`: one row per PlayStation Store product on sale (US): title ID, name + normalised name, kind (FULL_GAME, ADD_ON_PACK…), consoles, was/now cents, discount, picture, matched `game_id`, `seen_at` |
| 32 | PlayStation popularity | `ps_store_offers.store_rank`: position in the store's Best Selling order |
| 33 | PlayStation catalogue | `ps_store_catalog`: every PS5/PS4 game, edition and bundle in the US store, on sale or not (same columns as `ps_store_offers` minus `game_id`); `store_rank` is the better of its PS5/PS4 Best Selling positions. Refilled nightly by `refreshPsCatalog`, ~17,000 rows |
| 38 | Free games | `free_games` (GamerPower id, title, store, platforms, worth, image, claim_url, ends_at, seen_at) |
| 37 | Nerd titles | Renames worn level titles (users.title_key / title_label) to the new names that all end in "Nerd" |
| 36 | RetroAchievements hardcore | `ra_softcore_unlocks` (user, achievement, date): softcore-only unlocks, shown but never counted. Only hardcore unlocks go in `user_achievements`. The migration cleared older retro unlocks (they didn't say which mode) and marked retro games for a full re-read on the next sync |
| 35 | RetroAchievements | `ra_games`: every RetroAchievements game with a set (id, title, `norm`, system, icon, achievement count, points; nightly). `ra_link_requests`: a member's pending motto code (username, ULID, code; 1 day) |
| 34 | Xbox Store | `xbox_store`: Xbox Store games (US): name, `norm`, consoles (XSX/XB1/PC), regular and sale price, % off, sale end, art, `store_rank` (catalogue Most Popular, weekly), `sale_rank` (Most Popular among sales, nightly), `game_pass`, `deal_seen_at` |
| 28 | Hunt Finder | `games.console` (PSN trophyTitlePlatform, e.g. 'PS4,PSVITA') |
| 27 | Test friends | `users.mirror_of` (uuid → users): copy of another member's games and achievements |
| 26 | Public profiles | `users.profile_private` (boolean, default false) |
| 25 | Top trophy everywhere | `user_cred` view: +300 per game at 100% (was +100) |
| 10 | admin | `users.role` (member/moderator/admin), `users.banned_at`, `users.ban_reason`; `events` (views/clicks); `error_log`; `admin_seen` |
| 9 | community | `game_videos(game_id, rank, video_id, title, channel)`, `games.videos_searched_at`, `users.community_ok_at`, `forum_threads`, `forum_posts`, `forum_reports` |
| 8 | deals | `steam_store.metacritic`, `steam_store.deal_seen_at`, index on discounted games |
| 7 | wish list | `wishlist(user_id, platform, external_id, name, added_at)`, PK on all three ids |
| 6 | guides | `guide_videos(achievement_id PK, video_id, title, channel, source live/nightly, searched_at)`; `api_quota(day, api, used)` for rate-limited APIs |
| 5 | steam store info | `steam_store(appid PK, name, genres text[], is_free, currency, price_initial, price_final, discount_pct, popular_rank, fetched_at)` — public store facts, no personal data |

## Main tables
- **users** — `id`, `cognito_sub`, `email`, `display_name`, `is_admin`, `invite_code`, `founding`.
- **linked_accounts** — one per (user, platform): `external_id` (Steam ID / PSN account ID), `display_name`, `avatar_url`, `sync_status` (`never|running|done|private|error`), `sync_message`, `last_synced_at`. `verified` = false for PlayStation links made without the About me code (no cred or leaderboard until verified).
- **games** — `(platform, external_id)` unique: Steam app id or PSN `npCommunicationId`; `name`, `icon_url`, schema refresh time.
- **achievements** — per game: `api_name` (Steam api name / PSN trophy id), `name`, `description`, `global_percent`, `trophy_type` (PlayStation).
- **user_games** — playtime, last played; **user_achievements** — `(user_id, achievement_id, unlocked_at)`.
- **friendships** — both directions stored.
- **psn_link_requests** — pending PlayStation verifications (1 day).

## Views
- **user_game_progress** — per user × game: total, unlocked, platform, icon, last played.
- **user_cred** — per user: cred, achievements, games, completions.

All user data cascades on `DELETE FROM users`.
- **39 `nintendo_store`**: nsuid (pk), name, norm, platform ('Switch' / 'Switch 2'), base_cents, sale_cents, discount_pct, image_url (square), url, rating (ESRB), store_rank, deal_seen_at.
- **40 `critic_scores`**: norm (pk), score (0-100 or NULL), reviews, fetched_at.
