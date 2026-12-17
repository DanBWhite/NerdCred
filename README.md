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
Visitors ─▶ Cloudflare (your domain, HTTPS) ─▶ Cloudflare Tunnel ─▶ EC2 web server (no open ports)
                                                                    ├─ Next.js app (pm2)
                                                                    └─ Postgres, data on its own disk
Sign-in: Amazon Cognito
```

Two SAM templates, deployed by `.github/workflows/deploy.yml` on every merge to `main`:

| Stack | Template | What's in it | Teardown |
|---|---|---|---|
| `nerdcred-data` | `templates/data.yaml` | The database disk (with 7 days of daily snapshots), Cognito user pool (sign-in), session secret, security group, the server's IAM role | Never. Termination protection is on; the disk, users and secret are kept even if the stack is deleted. |
| `nerdcred-app` | `templates/app.yaml` | The EC2 web server (Ubuntu ARM, Node 20, Postgres, cloudflared) | Any time: `aws cloudformation delete-stack --stack-name nerdcred-app`. The next push (or a manual run from the Actions tab) rebuilds it, re-attaches the database disk and reconnects the tunnel, with no other setup. |

Postgres runs on the web server but keeps its data on a separate disk owned by the data stack, so rebuilding the server never loses data. The app connects over Postgres's local socket, so there's no database password and no database port.

The workflow deploys the code through AWS Systems Manager: the server pulls the exact commit from GitHub, builds it (`scripts/instance-deploy.sh`), restarts it with pm2 and checks `/api/health` (which also tests the database connection). No SSH, no keys, no inbound ports.

### One-time setup
1. **AWS account**: the account needs full ("advanced") features, not the simplified free-plan view, so you can create IAM roles.
2. **GitHub permission in AWS**: in the CloudFormation console, create a stack named `nerdcred-github` from `infra/github-oidc-role.yaml`. Set `CreateOidcProvider` to `false` only if the account already has the GitHub identity provider.
3. **Cloudflare Tunnel**: in the Cloudflare dashboard (Zero Trust → Networks → Tunnels), create a tunnel, add a public hostname (e.g. `nerdcred.com`) pointing to `http://localhost:3000`, and copy the tunnel token. Then in AWS CloudShell:
   ```bash
   aws ssm put-parameter --name /nerdcred/cloudflare-tunnel-token --type SecureString --value '<TOKEN>'
   ```
4. **GitHub repo → Settings → Secrets and variables → Actions → Variables**:
   - `AWS_ACCOUNT_ID`: your 12-digit AWS account ID (not a secret)
   - optional: `SITE_DOMAIN` (default `nerdcred.com`), `AWS_REGION` (default `us-east-1`), `EC2_INSTANCE_TYPE` (default `t4g.micro`)

None of these need redoing when the web server is torn down.

### Settings the app receives
`scripts/instance-deploy.sh` writes these environment variables for the app on each deploy: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `SITE_URL`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`, `COGNITO_CLIENT_SECRET`, `COGNITO_ISSUER`, `COGNITO_DOMAIN`.

### Rough monthly cost (us-east-1, on-demand)
EC2 t4g.micro ~$6.13, server disk 12 GB ~$0.96, database disk 10 GB ~$0.80, snapshots ~$0.25, public IPv4 address ~$3.65, session secret $0.40. About $12/month. Cognito is free up to 10,000 monthly users, Cloudflare Tunnel is free, and Systems Manager deploys are free.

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
