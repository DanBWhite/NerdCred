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

## Automated deploy (GitHub Actions + AWS SAM)

Every push to `main` runs `.github/workflows/deploy.yml`, which:
1. Runs `sam deploy` on `template.yaml` to create or update the EC2 instance (Ubuntu 22.04, Node 20, pm2, fixed Elastic IP, ports 22 and 3000 open).
2. Builds the Next.js standalone app on the GitHub runner.
3. rsyncs it to the instance over SSH and restarts it with pm2, then checks the site responds.

### One-time setup
1. **EC2 key pair**: in the EC2 console, create a key pair (e.g. `nerdcred-deploy`) and download the `.pem` file.
2. **AWS sign-in for GitHub**: in the CloudFormation console, create a stack from `infra/github-oidc-role.yaml`. Set `CreateOidcProvider` to `false` if your account already has the GitHub identity provider. Copy the `RoleArn` output.
3. **GitHub repo settings → Secrets and variables → Actions**:
   - Secret `EC2_SSH_KEY`: the full contents of the `.pem` file
   - Variable `AWS_ROLE_ARN`: the role ARN from step 2
   - Variable `EC2_KEY_PAIR`: the key pair name from step 1
   - Optional variables: `AWS_REGION` (default `us-east-1`), `EC2_INSTANCE_TYPE` (default `t3.micro`)
4. Push to `main`, or run the workflow by hand from the Actions tab. The site URL is printed in the run log.

To tear everything down: `sam delete --stack-name nerdcred`.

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
