# Jobs, deploys & infrastructure

## Background jobs
- **ps-deals** (by hand: `nerdcred-job ps-deals`): just the PlayStation Store deals, also part of the nightly run.
- **ra-catalog** (by hand: `nerdcred-job ra-catalog`): the RetroAchievements catalogue, one call per system (~50), also nightly. Members' RetroAchievements accounts re-sync in the nightly steam-refresh run.
- **xbox-store** (by hand: `nerdcred-job xbox-store`): the whole Xbox Store catalogue (~730 pages, ~18 min) plus sales and Game Pass flags. The nightly run reads only the games on sale (~4 min), and the whole catalogue on Sundays.
- **ps-catalog** (by hand: `nerdcred-job ps-catalog`): just the PlayStation Store games catalogue (PS5 + PS4, ~175 pages, ~6 min), also part of the nightly run, after the deals.
- **steam-refresh** (nightly systemd timer → `POST /api/jobs/steam-refresh` with `x-job-token`). Re-syncs linked Steam and PlayStation accounts, then refreshes Steam store info (genres, prices, most played) used for recommendations and the game page, refreshes Steam deals and the PlayStation Store deals (~95 requests, about 2 minutes), spends the day's leftover YouTube searches on guide videos, then on community videos for members' most-played games. Then adds up to 40 popular Steam games to Hunters (`seedHuntGames`), refreshes Retro Corner's "works great" list for every chip a member has added. Installed by `scripts/install-job-timers.sh`; enabled when a Steam key or PSN token exists. Can be run by hand with the **Run job** GitHub Action.

## Errors & analytics
- `instrumentation.js` sends every uncaught server error to `error_log` (Next.js `onRequestError`); browser errors come through `/api/track`. Both show on /admin with a red dot on the admin's avatar until marked seen.
- Nightly job prunes analytics (events after 120 days, errors after 90).

## GitHub Actions (`.github/workflows/`)
| Workflow | Trigger | Does |
|---|---|---|
| `deploy.yml` | push to `main` | Deploys `nerdcred-data` + `nerdcred-app` stacks, then the code over SSM (`scripts/instance-deploy.sh`), health check |
| `preview-deploy.yml` | manual | Branch preview at `<branch>.nerdcred.app`, optional copy of production data |
| `preview-teardown.yml` | manual, branch delete, nightly | Removes previews / stops or deletes the preview server |
| `run-job.yml` | manual | Runs a background job on production |

## Scripts (`scripts/`)
- **instance-deploy.sh** — on the server: tunnel, config, reads secrets from Parameter Store (`/nerdcred/steam-api-key`, optional `/nerdcred/psn-npsso`, optional `/nerdcred/openxbl-public-key` (plain String; turns on Xbox linking), optional `/nerdcred/youtube-api-key`; optional plain parameters `/nerdcred/adsense-client` and `/nerdcred/adsense-slot`), writes env file, builds, restarts pm2, installs timers, health check.
- **preview-deploy.sh / preview-restore.sh / preview-callback.sh** — preview equivalents (PSN token at `/nerdcred/preview/psn-npsso`; OpenXBL public key at `/nerdcred/preview/openxbl-public-key`, else the live one, and Xbox linking only finishes while the xbl.io app callback points at the preview).
- **install-job-timers.sh** — systemd timer for the nightly refresh.

## AWS stacks
See the README table: `nerdcred-data` (kept: database disk + snapshots, Cognito, secrets, budget kill switch), `nerdcred-app` (production server), `nerdcred-preview`, `nerdcred-github` (OIDC deploy role).

## IGDB credentials
- SecureStrings `/nerdcred/igdb-client-id` and `/nerdcred/igdb-client-secret` (a Twitch developer app). `scripts/instance-deploy.sh` reads them into `IGDB_CLIENT_ID` / `IGDB_CLIENT_SECRET`; without them IGDB search is off. To rotate: Twitch console → app → New Secret → update the parameter → redeploy.
- The nightly job also runs `fillGameMeta` (IGDB game info for members' games, up to 400 a night, ~4 requests a second).

## Updating the server image (monthly, on purpose)
- The web server's Ubuntu image is **pinned** (`AMI_ID` in `.github/workflows/deploy.yml`, passed as `AmiId` to `templates/app.yaml`). Before Dec 31 2026 it followed Canonical's "latest" parameter, so a deploy after a new Ubuntu image quietly replaced the server (that's how i-018f… became i-06f76…).
- To update (about monthly, at a quiet time, no jobs running): look up the newest image with `aws ssm get-parameter --name /aws/service/canonical/ubuntu/server/22.04/stable/current/arm64/hvm/ebs-gp2/ami-id`, put that id in `AMI_ID`, merge. The deploy replaces the server (a few minutes down); the database disk moves over. Update the instance id anywhere it's written down.

## Sign-in page look
- Managed login branding for the `nerdcred-web` client. To change colours or the logo, edit `scripts/cognito_branding.py` and run it with AWS credentials (`python3 scripts/cognito_branding.py`). It resets to Cognito's defaults and re-applies, so it's safe to re-run. The preview pool isn't branded.
- `nerdcred-job nintendo-store`: refresh Nintendo eShop sales by hand (also part of the nightly steam-refresh).
- `nerdcred-job critic-scores`: fill critic scores for PS/Xbox/Nintendo deals by hand (up to 20,000 names; nightly does 3,000).
