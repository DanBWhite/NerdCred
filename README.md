# Nerdcred — Next.js Version (Round 1)

Rewritten in **Next.js 15** (App Router) with the same Round 1 features:
- Leaderboard (platform tabs)
- Popular with hunters (recommendations)
- Trending unlocks (last 7 days)

Sample data lives in `lib/data.js` and is served via API routes (`/api/leaderboard`, `/api/recommendations`, `/api/trending`).

## Local development
```bash
npm install
npm run dev
```
Open http://localhost:3000

## How it runs on AWS

```
nerdcred.app ─────────▶ Cloudflare ─▶ Tunnel ─▶ Production server (no open ports)
                                                  ├─ Next.js app
                                                  └─ Postgres, data on its own kept disk
<branch>.nerdcred.app ─▶ Cloudflare Access (private) ─▶ Tunnel ─▶ Preview server (no open ports)
                                                  ├─ nginx routes by subdomain
                                                  └─ one app + one test database per branch
Sign-in: Amazon Cognito (separate user pools for production and previews)
```

| Stack | Template | What's in it | Teardown |
|---|---|---|---|
| `nerdcred-data` | `templates/data.yaml` | Database disk (daily snapshots, 7 kept), Cognito user pools, session secret, security group, server roles | Never. Termination protection on; disk, users and secret kept even if the stack is deleted. |
| `nerdcred-app` | `templates/app.yaml` | Production server (Ubuntu ARM t4g.micro, Node 20, Postgres, cloudflared) | Any time. The next deploy rebuilds it and re-attaches the database disk. |
| `nerdcred-preview` | `templates/preview.yaml` | Shared preview server (t4g.small) | Any time, from the **Tear down preview** action. |

## GitHub Actions

| Action | When | What it does |
|---|---|---|
| **Deploy NerdCred** | Every merge to `main` (or run by hand) | Updates `nerdcred-data` and `nerdcred-app`, deploys the code, prints the link to https://nerdcred.app |
| **Deploy preview** | Run by hand: *Actions → Deploy preview → Run workflow → pick the branch* | Turns the preview server on if needed, deploys that branch to `https://<branch>.nerdcred.app`, prints the link |
| **Tear down preview** | Run by hand, plus automatically when a branch is deleted and every night (~11 PM Eastern) | Choose: remove this branch's preview, turn the preview server off, or delete the preview server entirely |

Branch names become web addresses automatically: `feature/Leaderboard` → `feature-leaderboard.nerdcred.app`.
All actions work from the GitHub mobile app.

## One-time setup
1. **AWS account**: full ("advanced") features, and the organization policy must allow N. Virginia.
2. **GitHub permission in AWS**: in CloudFormation (N. Virginia), create a stack named `nerdcred-github` from `infra/github-oidc-role.yaml`. `BranchPattern` `*` lets every branch deploy previews.
3. **GitHub repo variable** (Settings → Secrets and variables → Actions → Variables): `AWS_ACCOUNT_ID`. Optional: `SITE_DOMAIN` (default `nerdcred.app`), `AWS_REGION` (default `us-east-1`), `EC2_INSTANCE_TYPE` (default `t4g.micro`), `PREVIEW_INSTANCE_TYPE` (default `t4g.small`).
4. **Cloudflare, production tunnel** (Zero Trust → Networks → Tunnels → Create tunnel, e.g. `nerdcred-prod`):
   - Public hostname `nerdcred.app` → `http://localhost:3000`
   - Copy the token, then in AWS CloudShell:
     `aws ssm put-parameter --name /nerdcred/cloudflare-tunnel-token --type SecureString --value '<TOKEN>'`
   - `www.nerdcred.app`: add a redirect rule (Rules → Redirect Rules) to `https://nerdcred.app`, with a proxied DNS record for `www`.
5. **Cloudflare, preview tunnel** (a second tunnel, e.g. `nerdcred-preview`):
   - Public hostname `*.nerdcred.app` → `http://localhost:8080`
   - If Cloudflare doesn't create the DNS record for the wildcard, add a proxied `CNAME` record `*` → `<tunnel-id>.cfargotunnel.com`
   - Copy the token, then in CloudShell:
     `aws ssm put-parameter --name /nerdcred/preview/cloudflare-tunnel-token --type SecureString --value '<TOKEN>'`
   - **Keep previews private**: Zero Trust → Access → Applications → Add → Self-hosted, domain `*.nerdcred.app`, policy *Allow* → *Emails* → your email.

None of this needs redoing when a server is torn down.

## Rough monthly cost (us-east-1, on-demand)
- Production: EC2 t4g.micro ~$6.13, server disk ~$0.96, database disk ~$0.80, snapshots ~$0.25, public IPv4 ~$3.65, secret $0.40 → **about $12**
- Preview server: t4g.small ~$0.017/hour plus public IPv4 ~$0.005/hour only while it's on; its 20 GB disk ~$1.60/month always. With the nightly shutoff and a few hours of testing a week, **about $2–4**. Left on all month: ~$17.
- Cognito free up to 10,000 monthly users; Cloudflare Tunnel and Access (up to 50 users) free; Systems Manager deploys free.

## Deploy to EC2 manually (build locally → push)

### One-time on EC2
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2
mkdir -p ~/nerdcred
```
Open port **3000** in the security group.

### Deploy
```bash
chmod +x deploy.sh
./deploy.sh ubuntu@YOUR_EC2_IP
```

The script:
1. Builds the Next.js app locally (`next build` with `output: 'standalone'`)
2. rsyncs the standalone output to the instance
3. Restarts with pm2

After deploy, visit `http://<EC2-IP>:3000`.

### Manual alternative
```bash
npm install && npm run build
# Then rsync .next/standalone, .next/static, etc. and run `node server.js` on the server
```

## Notes
- Uses Next.js standalone output for a simple Node process on EC2 (no need for a separate reverse proxy for Round 1).
- Images are unoptimized to keep the EC2 setup minimal.
- All interactive parts are client components; data is fetched from the co-located API routes.
