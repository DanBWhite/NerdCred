#!/bin/bash
# Runs ON the production server (as root), called by instance-deploy.sh.
# Installs systemd timers that start NerdCred's leaderboard jobs:
#   steam-refresh  - nightly, 08:00 UTC (3 AM Eastern)
#   steam-discover - weekly, Sundays 09:00 UTC
# Usage: install-job-timers.sh <enable|disable>
set -euo pipefail
MODE="${1:-enable}"

cat > /usr/local/bin/nerdcred-job <<'SCRIPT'
#!/bin/bash
# Starts a NerdCred background job by hand or from a timer: nerdcred-job steam-discover | steam-refresh
curl -fsS -X POST -H "x-job-token: $(cat /opt/nerdcred/job-token)" "http://127.0.0.1:3000/api/jobs/$1"
echo
SCRIPT
chmod 755 /usr/local/bin/nerdcred-job

for job in steam-refresh steam-discover; do
  cat > /etc/systemd/system/nerdcred-$job.service <<UNIT
[Unit]
Description=NerdCred $job
[Service]
Type=oneshot
ExecStart=/usr/local/bin/nerdcred-job $job
UNIT
done

cat > /etc/systemd/system/nerdcred-steam-refresh.timer <<'UNIT'
[Unit]
Description=Nightly refresh of Steam leaderboard players
[Timer]
OnCalendar=*-*-* 08:00:00 UTC
Persistent=true
RandomizedDelaySec=10m
[Install]
WantedBy=timers.target
UNIT

cat > /etc/systemd/system/nerdcred-steam-discover.timer <<'UNIT'
[Unit]
Description=Weekly discovery of new Steam leaderboard players
[Timer]
OnCalendar=Sun *-*-* 09:00:00 UTC
Persistent=true
RandomizedDelaySec=10m
[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
if [ "$MODE" = "enable" ]; then
  systemctl enable --now nerdcred-steam-refresh.timer nerdcred-steam-discover.timer
  echo "Leaderboard jobs scheduled"
else
  systemctl disable --now nerdcred-steam-refresh.timer nerdcred-steam-discover.timer 2>/dev/null || true
  echo "Leaderboard jobs disabled until a Steam API key is added"
fi
