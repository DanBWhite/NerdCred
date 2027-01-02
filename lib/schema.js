// Database migrations. Each runs once, in order, and is recorded in schema_migrations.
// Never edit a migration that has shipped; add a new one instead.

export const MIGRATIONS = [
  {
    id: 1,
    name: 'users, platforms, games, achievements',
    sql: `
      CREATE TABLE users (
        id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        cognito_sub   text UNIQUE NOT NULL,
        email         text,
        display_name  text NOT NULL,
        is_admin      boolean NOT NULL DEFAULT false,
        created_at    timestamptz NOT NULL DEFAULT now(),
        last_login_at timestamptz NOT NULL DEFAULT now()
      );

      -- A user's account on a gaming platform (Steam now; Xbox, PlayStation... later)
      CREATE TABLE linked_accounts (
        id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        platform       text NOT NULL,
        external_id    text NOT NULL,
        display_name   text,
        avatar_url     text,
        sync_status    text NOT NULL DEFAULT 'never',   -- never | running | done | private | error
        sync_message   text,
        sync_started_at timestamptz,
        last_synced_at timestamptz,
        created_at     timestamptz NOT NULL DEFAULT now(),
        UNIQUE (platform, external_id),
        UNIQUE (user_id, platform)
      );

      CREATE TABLE games (
        id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        platform               text NOT NULL,
        external_id            text NOT NULL,
        name                   text NOT NULL,
        icon_url               text,
        achievements_synced_at timestamptz,
        UNIQUE (platform, external_id)
      );

      CREATE TABLE achievements (
        id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        game_id        uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
        api_name       text NOT NULL,
        name           text NOT NULL,
        description    text,
        icon_url       text,
        global_percent numeric(6,3),
        UNIQUE (game_id, api_name)
      );

      CREATE TABLE user_games (
        user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        game_id          uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
        playtime_minutes integer NOT NULL DEFAULT 0,
        last_played_at   timestamptz,
        PRIMARY KEY (user_id, game_id)
      );

      CREATE TABLE user_achievements (
        user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        achievement_id uuid NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
        unlocked_at    timestamptz,
        PRIMARY KEY (user_id, achievement_id)
      );
      CREATE INDEX user_achievements_unlocked_at ON user_achievements (unlocked_at DESC);

      -- Cred for one achievement: 10 to 100, rarer is worth more (unknown rarity counts as 50%)
      CREATE FUNCTION achievement_cred(pct numeric) RETURNS integer
        LANGUAGE sql IMMUTABLE AS $$ SELECT 10 + round((100 - coalesce(pct, 50)) * 0.9)::integer $$;

      CREATE VIEW user_game_progress AS
        SELECT ug.user_id, ug.game_id, g.platform, g.name, g.icon_url, ug.last_played_at,
               coalesce(t.total, 0)    AS total,
               coalesce(u.unlocked, 0) AS unlocked
        FROM user_games ug
        JOIN games g ON g.id = ug.game_id
        LEFT JOIN (SELECT game_id, count(*) AS total FROM achievements GROUP BY game_id) t ON t.game_id = ug.game_id
        LEFT JOIN (SELECT ua.user_id, a.game_id, count(*) AS unlocked
                   FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                   GROUP BY ua.user_id, a.game_id) u ON u.user_id = ug.user_id AND u.game_id = ug.game_id;

      -- Total cred = achievement cred + 100 for every game at 100%
      CREATE VIEW user_cred AS
        SELECT us.id AS user_id, us.display_name,
               coalesce(ach.cred, 0) + 100 * coalesce(cmp.completed, 0) AS cred,
               coalesce(ach.n, 0)         AS achievements,
               coalesce(gp.games, 0)      AS games,
               coalesce(cmp.completed, 0) AS completions
        FROM users us
        LEFT JOIN (SELECT ua.user_id, count(*) AS n, sum(achievement_cred(a.global_percent)) AS cred
                   FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                   GROUP BY ua.user_id) ach ON ach.user_id = us.id
        LEFT JOIN (SELECT user_id, count(*) AS games FROM user_games GROUP BY user_id) gp ON gp.user_id = us.id
        LEFT JOIN (SELECT user_id, count(*) AS completed FROM user_game_progress
                   WHERE total > 0 AND unlocked = total GROUP BY user_id) cmp ON cmp.user_id = us.id;
    `,
  },
  {
    id: 2,
    name: 'unclaimed steam players, opt-outs, job runs',
    sql: `
      -- Players discovered from public Steam data have no NerdCred login until they claim it
      ALTER TABLE users ALTER COLUMN cognito_sub DROP NOT NULL;
      ALTER TABLE users ADD COLUMN source text NOT NULL DEFAULT 'signup';   -- signup | steam_discovery

      -- Steam accounts whose owners asked not to be listed
      CREATE TABLE steam_optouts (
        steam_id   text PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now()
      );

      -- Discovered players whose game details were private; not re-checked for 90 days
      CREATE TABLE steam_private_skips (
        steam_id   text PRIMARY KEY,
        checked_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE job_runs (
        name             text PRIMARY KEY,
        status           text NOT NULL DEFAULT 'idle',
        last_started_at  timestamptz,
        last_finished_at timestamptz,
        last_result      text
      );
    `,
  },
  {
    id: 3,
    name: 'members-only leaderboard, friends, invites, founding hunters',
    sql: `
      -- Leaderboards are members-only: remove any player who never signed up
      DELETE FROM users WHERE cognito_sub IS NULL;
      DROP TABLE IF EXISTS steam_optouts;
      DROP TABLE IF EXISTS steam_private_skips;

      ALTER TABLE users ADD COLUMN invite_code text UNIQUE;
      ALTER TABLE users ADD COLUMN founding boolean NOT NULL DEFAULT false;
      UPDATE users SET invite_code = substr(md5(random()::text || id::text), 1, 10) WHERE invite_code IS NULL;
      UPDATE users SET founding = true;   -- everyone who joined before this is a founder

      -- Friendships are stored both ways (a row per direction)
      CREATE TABLE friendships (
        user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        friend_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, friend_id),
        CHECK (user_id <> friend_id)
      );
    `,
  },
  {
    id: 4,
    name: 'playstation link requests',
    sql: `
      -- One pending "put this code in your About me" check per member
      CREATE TABLE psn_link_requests (
        user_id    uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        online_id  text NOT NULL,
        account_id text NOT NULL,
        avatar_url text,
        code       text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `,
  },
  {
    id: 5,
    name: 'steam store info: genres, prices, popular games',
    sql: `
      -- Public Steam store facts per app (no personal data): genres, price, popularity rank
      CREATE TABLE steam_store (
        appid          text PRIMARY KEY,
        name           text,
        genres         text[] NOT NULL DEFAULT '{}',
        is_free        boolean NOT NULL DEFAULT false,
        currency       text,
        price_initial  integer,          -- cents, regular price
        price_final    integer,          -- cents, current price
        discount_pct   integer NOT NULL DEFAULT 0,
        popular_rank   integer,          -- position on Steam's most-played chart, null if not on it
        fetched_at     timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX steam_store_popular ON steam_store (popular_rank) WHERE popular_rank IS NOT NULL;
    `,
  },
  {
    id: 6,
    name: 'achievement guide videos and API quota',
    sql: `
      -- One YouTube guide per achievement (video_id NULL = searched, nothing suitable found)
      CREATE TABLE guide_videos (
        achievement_id uuid PRIMARY KEY REFERENCES achievements(id) ON DELETE CASCADE,
        video_id      text,
        title         text,
        channel       text,
        source        text NOT NULL,            -- 'live' (a member asked) or 'nightly'
        searched_at   timestamptz NOT NULL DEFAULT now()
      );
      -- Daily usage of rate-limited APIs (YouTube: 10,000 units/day, a search costs 100)
      CREATE TABLE api_quota (
        day   date NOT NULL,
        api   text NOT NULL,
        used  integer NOT NULL DEFAULT 0,
        PRIMARY KEY (day, api)
      );
    `,
  },
  {
    id: 7,
    name: 'wish list',
    sql: `
      -- Games a member wants. Removed automatically once the game shows up in their library.
      CREATE TABLE wishlist (
        user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        platform    text NOT NULL,
        external_id text NOT NULL,
        name        text NOT NULL,
        added_at    timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, platform, external_id)
      );
    `,
  },
  {
    id: 8,
    name: 'deals: metacritic score and when a sale was last seen',
    sql: `
      ALTER TABLE steam_store ADD COLUMN metacritic integer;
      ALTER TABLE steam_store ADD COLUMN deal_seen_at timestamptz;
      CREATE INDEX steam_store_deals ON steam_store (discount_pct) WHERE discount_pct > 0;
    `,
  },
  {
    id: 9,
    name: 'community: game videos, boards, threads, posts, reports',
    sql: `
      -- Most-watched YouTube videos per game (community tab), saved so each game costs one search a month
      CREATE TABLE game_videos (
        game_id     uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
        rank        integer NOT NULL,
        video_id    text NOT NULL,
        title       text,
        channel     text,
        PRIMARY KEY (game_id, rank)
      );
      ALTER TABLE games ADD COLUMN videos_searched_at timestamptz;

      -- Members confirm they're 13+ and accept the community rules before posting
      ALTER TABLE users ADD COLUMN community_ok_at timestamptz;

      -- Threads live on the general Hunting board (game_id NULL) or on a game's board
      CREATE TABLE forum_threads (
        id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        game_id      uuid REFERENCES games(id) ON DELETE CASCADE,
        user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title        text NOT NULL,
        created_at   timestamptz NOT NULL DEFAULT now(),
        last_post_at timestamptz NOT NULL DEFAULT now(),
        hidden       boolean NOT NULL DEFAULT false
      );
      CREATE INDEX forum_threads_board ON forum_threads (game_id, last_post_at DESC);
      CREATE TABLE forum_posts (
        id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        thread_id  uuid NOT NULL REFERENCES forum_threads(id) ON DELETE CASCADE,
        user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        body       text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        hidden     boolean NOT NULL DEFAULT false
      );
      CREATE INDEX forum_posts_thread ON forum_posts (thread_id, created_at);
      CREATE INDEX forum_posts_user ON forum_posts (user_id, created_at DESC);
      -- One report per member per post; 3 reports hide a post until an admin looks
      CREATE TABLE forum_reports (
        post_id     uuid NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
        reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at  timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (post_id, reporter_id)
      );
    `,
  },
  {
    id: 10,
    name: 'admin: roles, bans, analytics events, error log',
    sql: `
      -- Roles on top of the Cognito admins group: member, moderator (community), admin (everything)
      ALTER TABLE users ADD COLUMN role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'moderator', 'admin'));
      ALTER TABLE users ADD COLUMN banned_at timestamptz;
      ALTER TABLE users ADD COLUMN ban_reason text;
      UPDATE users SET role = 'admin' WHERE is_admin;

      -- First-party analytics: page views and clicks. visitor is a random id kept in the browser, not personal data.
      CREATE TABLE events (
        id      bigserial PRIMARY KEY,
        at      timestamptz NOT NULL DEFAULT now(),
        kind    text NOT NULL CHECK (kind IN ('view', 'click')),
        path    text,
        target  text,
        visitor text,
        user_id uuid REFERENCES users(id) ON DELETE SET NULL
      );
      CREATE INDEX events_at ON events (at);
      CREATE INDEX events_kind_at ON events (kind, at);

      CREATE TABLE error_log (
        id      bigserial PRIMARY KEY,
        at      timestamptz NOT NULL DEFAULT now(),
        source  text NOT NULL,          -- 'server' or 'browser'
        message text NOT NULL,
        stack   text,
        path    text
      );
      CREATE INDEX error_log_at ON error_log (at);

      -- When an admin last looked at each alert area (errors, flags), for the alert dot
      CREATE TABLE admin_seen (
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        area    text NOT NULL,
        seen_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, area)
      );
    `,
  },
  {
    id: 11,
    name: 'steam store: real header image url',
    sql: `
      -- Newer Steam games keep art at hashed URLs, so we save the address Steam gives us
      ALTER TABLE steam_store ADD COLUMN header_image text;
    `,
  },
  {
    id: 12,
    name: 'profile: chosen title and avatar',
    sql: `
      -- The title a member wears and their avatar: a dressed-up pixel nerd or an unlocked achievement's icon
      ALTER TABLE users ADD COLUMN title_key text;
      ALTER TABLE users ADD COLUMN title_label text;
      ALTER TABLE users ADD COLUMN avatar_costume text;
      ALTER TABLE users ADD COLUMN avatar_tint text;
      ALTER TABLE users ADD COLUMN avatar_icon text;
    `,
  },
  {
    id: 13,
    name: 'playstation: link without the About me code (unverified)',
    sql: `
      -- Unverified links show trophies straight away but don't count toward cred or leaderboards
      ALTER TABLE linked_accounts ADD COLUMN verified boolean NOT NULL DEFAULT true;

      CREATE OR REPLACE VIEW user_cred AS
        SELECT us.id AS user_id, us.display_name,
               coalesce(ach.cred, 0) + 100 * coalesce(cmp.completed, 0) AS cred,
               coalesce(ach.n, 0)         AS achievements,
               coalesce(gp.games, 0)      AS games,
               coalesce(cmp.completed, 0) AS completions
        FROM users us
        LEFT JOIN (SELECT ua.user_id, count(*) AS n, sum(achievement_cred(a.global_percent)) AS cred
                   FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                   JOIN games g ON g.id = a.game_id
                   WHERE NOT EXISTS (SELECT 1 FROM linked_accounts la WHERE la.user_id = ua.user_id
                                     AND la.platform = g.platform AND NOT la.verified)
                   GROUP BY ua.user_id) ach ON ach.user_id = us.id
        LEFT JOIN (SELECT user_id, count(*) AS games FROM user_games GROUP BY user_id) gp ON gp.user_id = us.id
        LEFT JOIN (SELECT p.user_id, count(*) AS completed FROM user_game_progress p
                   WHERE p.total > 0 AND p.unlocked = p.total
                     AND NOT EXISTS (SELECT 1 FROM linked_accounts la WHERE la.user_id = p.user_id
                                     AND la.platform = p.platform AND NOT la.verified)
                   GROUP BY p.user_id) cmp ON cmp.user_id = us.id;
    `,
  },
  {
    id: 14,
    name: 'playstation: trophy type (platinum, gold, silver, bronze)',
    sql: `
      -- Lets the games page filter to platinums; PS games re-read their trophy list on the next sync
      ALTER TABLE achievements ADD COLUMN trophy_type text;
      UPDATE games SET achievements_synced_at = NULL WHERE platform = 'playstation';
    `,
  },
  {
    id: 15,
    name: 'playstation: DLC trophy groups; completion counts the base game only',
    sql: `
      -- PlayStation splits trophies into groups: 'default' is the base game, '001', '002'... are DLC packs
      ALTER TABLE achievements ADD COLUMN trophy_group text;
      ALTER TABLE games ADD COLUMN trophy_groups jsonb;   -- {"001": "Name of the DLC", ...}
      UPDATE games SET achievements_synced_at = NULL WHERE platform = 'playstation';

      -- Progress and 100% completion count the base game only (DLC trophies still earn cred one by one)
      CREATE OR REPLACE VIEW user_game_progress AS
        SELECT ug.user_id, ug.game_id, g.platform, g.name, g.icon_url, ug.last_played_at,
               coalesce(t.total, 0)    AS total,
               coalesce(u.unlocked, 0) AS unlocked
        FROM user_games ug
        JOIN games g ON g.id = ug.game_id
        LEFT JOIN (SELECT game_id, count(*) AS total FROM achievements
                   WHERE trophy_group IS NULL OR trophy_group = 'default' GROUP BY game_id) t ON t.game_id = ug.game_id
        LEFT JOIN (SELECT ua.user_id, a.game_id, count(*) AS unlocked
                   FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                   WHERE a.trophy_group IS NULL OR a.trophy_group = 'default'
                   GROUP BY ua.user_id, a.game_id) u ON u.user_id = ug.user_id AND u.game_id = ug.game_id;
    `,
  },
  {
    id: 16,
    name: 'steam store: release date (for the latest Metacritic scores on Explore)',
    sql: `
      ALTER TABLE steam_store ADD COLUMN release_date date;
      CREATE INDEX steam_store_scored ON steam_store (release_date DESC) WHERE metacritic IS NOT NULL;
    `,
  },
  {
    id: 17,
    name: 'linked accounts: platform stats (PlayStation trophy level + counts, Steam level)',
    sql: `ALTER TABLE linked_accounts ADD COLUMN stats jsonb;`,
  },
  {
    id: 18,
    name: 'steam store: developers + categories (single-player, multiplayer…) for Explore',
    sql: `
      ALTER TABLE steam_store ADD COLUMN developers text[] NOT NULL DEFAULT '{}';
      ALTER TABLE steam_store ADD COLUMN categories text[] NOT NULL DEFAULT '{}';
      -- Re-read store pages on the next refresh so the new fields fill in
      UPDATE steam_store SET fetched_at = 'epoch' WHERE name IS NOT NULL;
    `,
  },
  {
    id: 19,
    name: 'cred card: background theme + pinned favourite achievements',
    sql: `
      ALTER TABLE users ADD COLUMN card_theme text NOT NULL DEFAULT 'midnight';
      ALTER TABLE users ADD COLUMN card_pins uuid[] NOT NULL DEFAULT '{}';
    `,
  },
  {
    id: 20,
    name: 'game meta from IGDB (studios, genres, modes, series) for every platform',
    sql: `
      CREATE TABLE game_meta (
        game_id     uuid PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
        igdb_id     text,
        developers  text[] NOT NULL DEFAULT '{}',
        genres      text[] NOT NULL DEFAULT '{}',
        themes      text[] NOT NULL DEFAULT '{}',
        modes       text[] NOT NULL DEFAULT '{}',
        series      text,
        matched_at  timestamptz NOT NULL DEFAULT now()
      );
    `,
  },
  {
    id: 21,
    name: 'steam_store.adult (Steam "Adult Only Sexual Content" games are hidden everywhere)',
    sql: `ALTER TABLE steam_store ADD COLUMN IF NOT EXISTS adult boolean NOT NULL DEFAULT false;`,
  },
  {
    // Id 21 was first used by the reverted IGDB-covers change (#52), so the live database had already marked 21 as
    // done and never added the adult column. This repeats it safely (no-op where 21 did add it).
    id: 22,
    name: 'steam_store.adult, again (id 21 was already taken on live by the reverted art_covers migration)',
    sql: `ALTER TABLE steam_store ADD COLUMN IF NOT EXISTS adult boolean NOT NULL DEFAULT false;`,
  },
  {
    id: 23,
    name: 'topic_cache: shared, topic-keyed answers from outside services (e.g. IGDB "games in a series")',
    sql: `
      CREATE TABLE IF NOT EXISTS topic_cache (
        key        text PRIMARY KEY,           -- e.g. 'igdb:gamesBy:{"series":"Metal Gear"}'
        value      jsonb NOT NULL,
        fetched_at timestamptz NOT NULL DEFAULT now()
      );
    `,
  },
  {
    id: 24,
    name: 'Retro Corner: user_devices (handhelds you own) and compat_cache (saved compatibility answers)',
    sql: `
      CREATE TABLE IF NOT EXISTS user_devices (
        user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        device     text NOT NULL,                -- key from lib/devices.js, e.g. 'retroid-pocket-nova'
        added_at   timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, device)
      );
      CREATE TABLE IF NOT EXISTS compat_cache (
        key        text PRIMARY KEY,             -- e.g. 'emuready:game:<device id>:<title>', 'deck:<appid>'
        value      jsonb NOT NULL,
        fetched_at timestamptz NOT NULL DEFAULT now()
      );
    `,
  },
  {
    id: 25,
    name: 'top trophy for every platform: finishing a game to 100% is worth +300 (Sony platinum points) everywhere',
    sql: `
      -- Platinum on PlayStation, Full Steam, Good Old Glory, Epic Legend, Pixel Perfect (Xbox: none yet, Microsoft is adding its own):
      -- every game finished to 100% earns its platform's top trophy, worth +300 cred (was +100)
      CREATE OR REPLACE VIEW user_cred AS
        SELECT us.id AS user_id, us.display_name,
               coalesce(ach.cred, 0) + 300 * coalesce(cmp.completed, 0) AS cred,
               coalesce(ach.n, 0)         AS achievements,
               coalesce(gp.games, 0)      AS games,
               coalesce(cmp.completed, 0) AS completions
        FROM users us
        LEFT JOIN (SELECT ua.user_id, count(*) AS n, sum(achievement_cred(a.global_percent)) AS cred
                   FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                   JOIN games g ON g.id = a.game_id
                   WHERE NOT EXISTS (SELECT 1 FROM linked_accounts la WHERE la.user_id = ua.user_id
                                     AND la.platform = g.platform AND NOT la.verified)
                   GROUP BY ua.user_id) ach ON ach.user_id = us.id
        LEFT JOIN (SELECT user_id, count(*) AS games FROM user_games GROUP BY user_id) gp ON gp.user_id = us.id
        LEFT JOIN (SELECT p.user_id, count(*) AS completed FROM user_game_progress p
                   WHERE p.total > 0 AND p.unlocked = p.total
                     AND NOT EXISTS (SELECT 1 FROM linked_accounts la WHERE la.user_id = p.user_id
                                     AND la.platform = p.platform AND NOT la.verified)
                   GROUP BY p.user_id) cmp ON cmp.user_id = us.id;
    `,
  },
  {
    id: 26,
    name: 'public profiles: users.profile_private (off by default)',
    sql: `
      -- Your shared card link opens your full profile (games, achievements, rank) unless you turn this on
      ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_private boolean NOT NULL DEFAULT false;
    `,
  },
  {
    id: 27,
    name: 'test friend accounts (mirror_of) and hiding admins from public rankings',
    sql: `
      -- A test account that copies another member's games and achievements (kept in step after every sync)
      ALTER TABLE users ADD COLUMN IF NOT EXISTS mirror_of uuid REFERENCES users(id) ON DELETE CASCADE;
    `,
  },
  {
    id: 28,
    name: 'games.console (PlayStation: PS5 / PS4 / PS3 / PSVITA) for Hunt Finder',
    sql: `ALTER TABLE games ADD COLUMN IF NOT EXISTS console text;   -- from PSN trophyTitlePlatform, e.g. 'PS4,PSVITA'`,
  },
  {
    id: 29,
    name: 'steam_store.reviews (Steam review count) for the Most popular sort',
    sql: `ALTER TABLE steam_store ADD COLUMN IF NOT EXISTS reviews integer;   -- appdetails recommendations.total`,
  },
  {
    id: 30,
    name: 'Xbox linking: linked_accounts.secret_enc (the member\'s OpenXBL key, encrypted)',
    sql: `ALTER TABLE linked_accounts ADD COLUMN IF NOT EXISTS secret_enc text;   -- AES-256-GCM, see lib/xbox.js`,
  },
  {
    id: 31,
    name: 'PlayStation Store deals (ps_store_offers)',
    sql: `
      CREATE TABLE IF NOT EXISTS ps_store_offers (
        product_id   text PRIMARY KEY,          -- e.g. UP0002-PPSA01649_00-CODMW4STANDARD01
        np_title_id  text,                      -- the game it belongs to (add-ons share their game's)
        name         text NOT NULL,
        norm         text NOT NULL,             -- lib/psDeals.js normTitle, to match games and Steam deals by name
        kind         text,                      -- FULL_GAME, PREMIUM_EDITION, GAME_BUNDLE, ADD_ON_PACK, OTHER …
        kind_label   text,                      -- the store's wording, e.g. "Add-On"
        platforms    text[] NOT NULL DEFAULT '{}',
        base_cents   integer,
        sale_cents   integer,
        discount_pct integer,
        image_url    text,
        game_id      uuid REFERENCES games(id) ON DELETE SET NULL,
        seen_at      timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS ps_store_offers_title ON ps_store_offers (np_title_id);
      CREATE INDEX IF NOT EXISTS ps_store_offers_norm ON ps_store_offers (norm);
      CREATE INDEX IF NOT EXISTS ps_store_offers_game ON ps_store_offers (game_id);`,
  },
  {
    id: 32,
    name: 'PlayStation deals: best-selling rank',
    sql: `ALTER TABLE ps_store_offers ADD COLUMN IF NOT EXISTS store_rank integer;   -- position in the store's "Best Selling" order (0 = top)`,
  },
  {
    id: 33,
    name: 'PlayStation Store catalogue (ps_store_catalog): every PS5/PS4 game, on sale or not',
    sql: `
      CREATE TABLE IF NOT EXISTS ps_store_catalog (
        product_id   text PRIMARY KEY,
        np_title_id  text,
        name         text NOT NULL,
        norm         text NOT NULL,             -- lib/psDeals.js normTitle
        kind         text,
        kind_label   text,
        platforms    text[] NOT NULL DEFAULT '{}',
        base_cents   integer,
        sale_cents   integer,
        discount_pct integer,
        image_url    text,
        store_rank   integer,                   -- best-selling position in the PS5 or PS4 list (the better of the two)
        seen_at      timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS ps_store_catalog_norm ON ps_store_catalog (norm);`,
  },
  {
    id: 34,
    name: 'Xbox Store prices and Game Pass (xbox_store)',
    sql: `
      CREATE TABLE IF NOT EXISTS xbox_store (
        product_id   text PRIMARY KEY,          -- e.g. 9NP019G7NZXT
        name         text NOT NULL,
        norm         text NOT NULL,             -- lib/xboxStore.js xboxNorm, to match games and other stores by name
        platforms    text[] NOT NULL DEFAULT '{}',   -- XSX, XB1, PC
        base_cents   integer,
        sale_cents   integer,
        discount_pct integer NOT NULL DEFAULT 0,
        sale_ends    timestamptz,
        image_url    text,
        store_rank   integer,                   -- position in the full catalogue's Most Popular order (weekly)
        sale_rank    integer,                   -- position in the on-sale list's Most Popular order (nightly)
        game_pass    boolean NOT NULL DEFAULT false,
        seen_at      timestamptz NOT NULL DEFAULT now(),
        deal_seen_at timestamptz                -- last night the sale was seen
      );
      CREATE INDEX IF NOT EXISTS xbox_store_norm ON xbox_store (norm);
      CREATE INDEX IF NOT EXISTS xbox_store_sale ON xbox_store (discount_pct) WHERE discount_pct > 0;`,
  },
  {
    id: 35,
    name: 'RetroAchievements: catalogue of games with sets (ra_games) and link requests (ra_link_requests)',
    sql: `
      CREATE TABLE IF NOT EXISTS ra_games (
        game_id          integer PRIMARY KEY,     -- RetroAchievements game id
        title            text NOT NULL,
        norm             text NOT NULL,           -- lib/retroAchievements.js raNorm, to match titles
        console_id       integer,
        console_name     text,
        icon             text,
        num_achievements integer NOT NULL DEFAULT 0,
        points           integer NOT NULL DEFAULT 0,
        seen_at          timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS ra_games_norm ON ra_games (norm);
      CREATE INDEX IF NOT EXISTS ra_games_title ON ra_games (lower(title));
      CREATE TABLE IF NOT EXISTS ra_link_requests (
        user_id    uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        username   text NOT NULL,
        ulid       text NOT NULL,
        avatar_url text,
        code       text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );`,
  },
  {
    id: 36,
    name: 'RetroAchievements: only hardcore unlocks count; softcore unlocks kept apart (ra_softcore_unlocks)',
    sql: `
      CREATE TABLE IF NOT EXISTS ra_softcore_unlocks (
        user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        achievement_id uuid NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
        unlocked_at    timestamptz,
        PRIMARY KEY (user_id, achievement_id)
      );
      -- Unlocks saved before this didn't say hardcore or softcore: clear them and re-read every game on the next sync
      DELETE FROM user_achievements ua USING achievements a, games g
       WHERE a.id = ua.achievement_id AND g.id = a.game_id AND g.platform = 'retro';
      UPDATE games SET achievements_synced_at = NULL WHERE platform = 'retro';`,
  },
  {
    id: 37,
    name: 'Level titles all end in "Nerd": rename worn level titles',
    sql: `
      UPDATE users u SET title_key = 'level:' || m.new, title_label = m.new
      FROM (VALUES ('Newbie', 'Newbie Nerd'), ('Apprentice', 'Apprentice Nerd'), ('Adept', 'Adept Nerd'),
                   ('Loremaster', 'Loremaster Nerd'), ('Expert', 'Expert Nerd'), ('Arch-Nerd', 'Arch Nerd')) AS m(old, new)
      WHERE u.title_key = 'level:' || m.old;`,
  },
  {
    id: 38,
    name: 'Free games (GamerPower giveaways: free-to-keep games on Epic, Steam, GOG, Prime Gaming, Humble…)',
    sql: `
      CREATE TABLE IF NOT EXISTS free_games (
        id         text PRIMARY KEY,        -- GamerPower giveaway id
        title      text NOT NULL,
        store      text NOT NULL,           -- 'Epic Games Store', 'Steam', 'GOG', 'Prime Gaming'…
        platforms  text,
        worth      text,                    -- usual price, e.g. '$19.99'
        image      text,
        claim_url  text NOT NULL,
        ends_at    timestamptz,             -- NULL when the store gives no end date
        seen_at    timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS free_games_ends ON free_games (ends_at);`,
  },
  {
    id: 39,
    name: 'Nintendo eShop deals (US, read nightly from the public store search nintendo.com uses)',
    sql: `
      CREATE TABLE IF NOT EXISTS nintendo_store (
        nsuid        text PRIMARY KEY,       -- Nintendo's product id
        name         text NOT NULL,
        norm         text NOT NULL,          -- normTitle(name), to fold into other stores' tiles
        platform     text,                   -- 'Switch' or 'Switch 2'
        base_cents   integer,
        sale_cents   integer,
        discount_pct integer NOT NULL DEFAULT 0,
        image_url    text,                   -- square box art
        url          text,                   -- nintendo.com product page path
        rating       text,                   -- ESRB: E, E10, T, M
        store_rank   integer,                -- position in the store's own order (first-party first), top 1,000
        deal_seen_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS nintendo_store_norm ON nintendo_store (norm);
      CREATE INDEX IF NOT EXISTS nintendo_store_seen ON nintendo_store (deal_seen_at);`,
  },
  {
    id: 40,
    name: 'Critic scores for non-Steam deals (IGDB critic rating, by game name)',
    sql: `
      CREATE TABLE IF NOT EXISTS critic_scores (
        norm        text PRIMARY KEY,        -- normTitle(game name)
        score       integer,                 -- 0-100, NULL when IGDB has no critic rating (so we don't ask again for 30 days)
        reviews     integer,
        fetched_at  timestamptz NOT NULL DEFAULT now()
      );`,
  },
]
