#!/bin/bash
# Runs ON the web server (as root), started by GitHub Actions through AWS
# Systems Manager after the new code has been checked out in /opt/nerdcred/src.
# Usage: instance-deploy.sh <aws-region>
set -euo pipefail

REGION="${1:?region required}"
export AWS_DEFAULT_REGION="$REGION"
APP=/opt/nerdcred
SRC=$APP/src
ENV_FILE=$APP/app.env
AWS=$(command -v aws || echo /snap/bin/aws)

echo "=== Cloudflare Tunnel ==="
if systemctl is-active --quiet cloudflared; then
  echo "Tunnel already running"
elif TOKEN=$($AWS ssm get-parameter --name /nerdcred/cloudflare-tunnel-token --with-decryption \
               --query Parameter.Value --output text 2>/dev/null); then
  cloudflared service install "$TOKEN"
  echo "Tunnel connected"
else
  echo "WARNING: /nerdcred/cloudflare-tunnel-token not found in Parameter Store."
  echo "         The site will run but won't be reachable until the token is added and you redeploy."
fi

echo "=== Database ==="
systemctl is-active --quiet postgresql || systemctl start postgresql

echo "=== App settings ==="
CFG=$($AWS ssm get-parameter --name /nerdcred/config/app --query Parameter.Value --output text)
cfg() { echo "$CFG" | jq -r ".$1"; }
AUTH_SECRET=$($AWS secretsmanager get-secret-value --secret-id "$(cfg authSecretArn)" --query SecretString --output text)
CLIENT_SECRET=$($AWS cognito-idp describe-user-pool-client --user-pool-id "$(cfg cognitoUserPoolId)" \
                  --client-id "$(cfg cognitoClientId)" --query UserPoolClient.ClientSecret --output text)

# Optional: Steam Web API key (SecureString in Parameter Store). Without it, Steam linking is hidden.
STEAM_API_KEY=$($AWS ssm get-parameter --name /nerdcred/steam-api-key --with-decryption \
                  --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$STEAM_API_KEY" ] && echo "Steam API key found" || echo "No Steam API key at /nerdcred/steam-api-key - Steam syncing disabled"

# Token that lets this server's own timers start background jobs (stays on the server)
[ -f $APP/job-token ] || (umask 077; openssl rand -hex 32 > $APP/job-token)
JOB_TOKEN=$(cat $APP/job-token)

# Optional: NerdCred's own PlayStation sign-in token (SecureString). Without it, PlayStation linking is hidden.
PSN_NPSSO=$($AWS ssm get-parameter --name /nerdcred/psn-npsso --with-decryption \
              --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$PSN_NPSSO" ] && echo "PlayStation token found" || echo "No PlayStation token at /nerdcred/psn-npsso - PlayStation linking disabled"

# Optional: the OpenXBL app's public key (String, not secret). Without it, Xbox linking shows "Coming soon".
XBOX_PUBLIC_KEY=$($AWS ssm get-parameter --name /nerdcred/openxbl-public-key \
              --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$XBOX_PUBLIC_KEY" ] && echo "Xbox (OpenXBL) app key found" || echo "No OpenXBL public key at /nerdcred/openxbl-public-key - Xbox linking disabled"

# Optional: RetroAchievements Web API key (SecureString). Without it, RetroAchievements shows "Coming soon".
RA_API_KEY=$($AWS ssm get-parameter --name /nerdcred/retroachievements-api-key --with-decryption \
              --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$RA_API_KEY" ] && echo "RetroAchievements key found" || echo "No RetroAchievements key at /nerdcred/retroachievements-api-key - RetroAchievements disabled"

# Optional: YouTube Data API key for achievement guide videos (SecureString). Without it, guides show links only.
YOUTUBE_API_KEY=$($AWS ssm get-parameter --name /nerdcred/youtube-api-key --with-decryption \
              --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$YOUTUBE_API_KEY" ] && echo "YouTube API key found" || echo "No YouTube API key at /nerdcred/youtube-api-key - guide videos disabled"

# Optional: IGDB (Twitch developer app) for game info on every platform (SecureStrings). Without them, search is Steam + NerdCred only.
IGDB_CLIENT_ID=$($AWS ssm get-parameter --name /nerdcred/igdb-client-id --with-decryption --query Parameter.Value --output text 2>/dev/null || true)
IGDB_CLIENT_SECRET=$($AWS ssm get-parameter --name /nerdcred/igdb-client-secret --with-decryption --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$IGDB_CLIENT_ID" ] && echo "IGDB credentials found" || echo "No IGDB credentials at /nerdcred/igdb-client-id - IGDB search disabled"

# Optional: Google AdSense publisher ID (ca-pub-...) and ad unit ID. Not secret. Without them, no ads.
ADSENSE_CLIENT=$($AWS ssm get-parameter --name /nerdcred/adsense-client --query Parameter.Value --output text 2>/dev/null || true)
ADSENSE_SLOT=$($AWS ssm get-parameter --name /nerdcred/adsense-slot --query Parameter.Value --output text 2>/dev/null || true)

umask 027
cat > "$ENV_FILE" <<EOF
NODE_ENV=production
SITE_URL=https://$(cfg siteDomain)
# Postgres on this server, over its local socket (no password, no network port)
DATABASE_URL=postgresql://ubuntu@localhost/nerdcred?host=/var/run/postgresql
AUTH_SECRET=$AUTH_SECRET
AUTH_URL=https://$(cfg siteDomain)
COGNITO_USER_POOL_ID=$(cfg cognitoUserPoolId)
COGNITO_CLIENT_ID=$(cfg cognitoClientId)
COGNITO_CLIENT_SECRET=$CLIENT_SECRET
COGNITO_ISSUER=https://cognito-idp.$REGION.amazonaws.com/$(cfg cognitoUserPoolId)
COGNITO_DOMAIN=$(cfg cognitoDomain)
STEAM_API_KEY=$STEAM_API_KEY
ADSENSE_CLIENT=$ADSENSE_CLIENT
ADSENSE_SLOT=$ADSENSE_SLOT
PSN_NPSSO=$PSN_NPSSO
XBOX_PUBLIC_KEY=$XBOX_PUBLIC_KEY
RA_API_KEY=$RA_API_KEY
YOUTUBE_API_KEY=$YOUTUBE_API_KEY
IGDB_CLIENT_ID=$IGDB_CLIENT_ID
IGDB_CLIENT_SECRET=$IGDB_CLIENT_SECRET
NERDCRED_JOB_TOKEN=$JOB_TOKEN
EOF
chown root:ubuntu "$ENV_FILE"
chmod 640 "$ENV_FILE"

echo "=== Build ==="
sudo -u ubuntu -H bash -c "
  set -euo pipefail
  cd '$SRC'
  export NODE_OPTIONS=--max-old-space-size=1536
  if [ -f package-lock.json ]; then npm ci; else npm install --no-audit --no-fund; fi
  npm run build
  rm -rf '$APP/next'
  cp -r .next/standalone '$APP/next'
  mkdir -p '$APP/next/.next'
  cp -r .next/static '$APP/next/.next/static'
  if [ -d public ]; then cp -r public '$APP/next/public'; fi
"

echo "=== Restart ==="
sudo -u ubuntu -H bash -c "
  set -e
  pm2 delete nerdcred >/dev/null 2>&1 || true
  PORT=3000 HOSTNAME=127.0.0.1 pm2 start '$APP/next/server.js' --name nerdcred \
    --node-args='--env-file=$ENV_FILE' --update-env
  pm2 save
"

echo "=== Leaderboard jobs ==="
bash "$SRC/scripts/install-job-timers.sh" "$([ -n "$STEAM_API_KEY$PSN_NPSSO$XBOX_PUBLIC_KEY$RA_API_KEY" ] && echo enable || echo disable)"

echo "=== Health check ==="
for i in $(seq 1 20); do
  if body=$(curl -fsS http://127.0.0.1:3000/api/health 2>/dev/null); then
    echo "$body"
    echo "Deploy OK"
    exit 0
  fi
  sleep 3
done
echo "Health check failed. Recent app logs:"
sudo -u ubuntu -H pm2 logs nerdcred --lines 50 --nostream || true
exit 1
