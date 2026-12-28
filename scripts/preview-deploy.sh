#!/bin/bash
# Runs ON the preview server (as root), started by the "Deploy preview" action
# after the branch has been checked out to /opt/previews/<slug>/src.
# Usage: preview-deploy.sh <slug> <aws-region>
set -euo pipefail

SLUG="${1:?slug required}"
REGION="${2:?region required}"
export AWS_DEFAULT_REGION="$REGION"
AWS=$(command -v aws || echo /snap/bin/aws)
ROOT=/opt/previews
BASE=$ROOT/$SLUG
SRC=$BASE/src
DB="preview_${SLUG//-/_}"

CFG=$($AWS ssm get-parameter --name /nerdcred/preview/config --query Parameter.Value --output text)
cfg() { echo "$CFG" | jq -r ".$1"; }
HOST="$SLUG.$(cfg baseDomain)"

echo "=== Cloudflare Tunnel ==="
if systemctl is-active --quiet cloudflared; then
  echo "Tunnel already running"
elif TOKEN=$($AWS ssm get-parameter --name /nerdcred/preview/cloudflare-tunnel-token --with-decryption \
               --query Parameter.Value --output text 2>/dev/null); then
  cloudflared service install "$TOKEN"
else
  echo "WARNING: /nerdcred/preview/cloudflare-tunnel-token not found - preview won't be reachable until it's added."
fi

echo "=== Port ==="
if [ -f "$BASE/port" ]; then
  PORT=$(cat "$BASE/port")
else
  USED=$(cat $ROOT/*/port 2>/dev/null || true)
  for PORT in $(seq 3100 3199); do
    echo "$USED" | grep -qx "$PORT" || break
  done
  echo "$PORT" > "$BASE/port"
fi
echo "Port $PORT"

echo "=== Database $DB ==="
sudo -u ubuntu psql -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$DB'" | grep -q 1 \
  || sudo -u ubuntu createdb "$DB"

echo "=== App settings ==="
CLIENT_SECRET=$($AWS cognito-idp describe-user-pool-client --user-pool-id "$(cfg cognitoUserPoolId)" \
                  --client-id "$(cfg cognitoClientId)" --query UserPoolClient.ClientSecret --output text)
# Optional: Steam Web API key (SecureString in Parameter Store). Without it, Steam linking is hidden.
STEAM_API_KEY=$($AWS ssm get-parameter --name /nerdcred/preview/steam-api-key --with-decryption \
                  --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$STEAM_API_KEY" ] && echo "Steam API key found" || echo "No Steam API key at /nerdcred/preview/steam-api-key - Steam syncing disabled"

# Optional: NerdCred's own PlayStation sign-in token (SecureString). Without it, PlayStation linking is hidden.
PSN_NPSSO=$($AWS ssm get-parameter --name /nerdcred/preview/psn-npsso --with-decryption \
              --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$PSN_NPSSO" ] && echo "PlayStation token found" || echo "No PlayStation token at /nerdcred/preview/psn-npsso - PlayStation linking disabled"

# Optional: OpenXBL app public key (plain String). Preview-specific first, else the live one (it isn't secret).
# Linking only completes if the xbl.io app's callback points at this preview while testing.
XBOX_PUBLIC_KEY=$($AWS ssm get-parameter --name /nerdcred/preview/openxbl-public-key --query Parameter.Value --output text 2>/dev/null \
  || $AWS ssm get-parameter --name /nerdcred/openxbl-public-key --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$XBOX_PUBLIC_KEY" ] && echo "Xbox (OpenXBL) app key found" || echo "No OpenXBL public key - Xbox linking disabled"

# Optional: YouTube Data API key for achievement guide videos (SecureString). Without it, guides show links only.
YOUTUBE_API_KEY=$($AWS ssm get-parameter --name /nerdcred/preview/youtube-api-key --with-decryption \
              --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$YOUTUBE_API_KEY" ] && echo "YouTube API key found" || echo "No YouTube API key at /nerdcred/preview/youtube-api-key - guide videos disabled"

# Optional: Google AdSense publisher ID (ca-pub-...) and ad unit ID. Not secret. Without them, no ads.
ADSENSE_CLIENT=$($AWS ssm get-parameter --name /nerdcred/preview/adsense-client --query Parameter.Value --output text 2>/dev/null || true)
ADSENSE_SLOT=$($AWS ssm get-parameter --name /nerdcred/preview/adsense-slot --query Parameter.Value --output text 2>/dev/null || true)

umask 027
cat > "$BASE/app.env" <<EOF
NODE_ENV=production
SITE_URL=https://$HOST
DATABASE_URL=postgresql://ubuntu@localhost/$DB?host=/var/run/postgresql
AUTH_SECRET=$(cat $ROOT/auth-secret)
AUTH_URL=https://$HOST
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
YOUTUBE_API_KEY=$YOUTUBE_API_KEY
NERDCRED_PREVIEW=$SLUG
EOF
chown root:ubuntu "$BASE/app.env"
chmod 640 "$BASE/app.env"

echo "=== Build ==="
sudo -u ubuntu -H bash -c "
  set -euo pipefail
  cd '$SRC'
  export NODE_OPTIONS=--max-old-space-size=1536
  if [ -f package-lock.json ]; then npm ci; else npm install --no-audit --no-fund; fi
  npm run build
  rm -rf '$BASE/next'
  cp -r .next/standalone '$BASE/next'
  mkdir -p '$BASE/next/.next'
  cp -r .next/static '$BASE/next/.next/static'
  if [ -d public ]; then cp -r public '$BASE/next/public'; fi
"

echo "=== Start ==="
sudo -u ubuntu -H bash -c "
  set -e
  pm2 delete 'preview-$SLUG' >/dev/null 2>&1 || true
  PORT=$PORT HOSTNAME=127.0.0.1 pm2 start '$BASE/next/server.js' --name 'preview-$SLUG' \
    --node-args='--env-file=$BASE/app.env' --update-env
  pm2 save
"

echo "=== Route $HOST ==="
cat > /etc/nginx/previews/$SLUG.conf <<EOF
server {
  listen 127.0.0.1:8080;
  server_name $HOST;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
EOF
nginx -t && systemctl reload nginx

echo "=== Health check ==="
for i in $(seq 1 20); do
  if body=$(curl -fsS -H "Host: $HOST" http://127.0.0.1:8080/api/health 2>/dev/null); then
    echo "$body"
    echo "Preview OK: https://$HOST"
    exit 0
  fi
  sleep 3
done
echo "Health check failed. Recent logs:"
sudo -u ubuntu -H pm2 logs "preview-$SLUG" --lines 50 --nostream || true
exit 1
