#!/bin/bash
# Runs ON the preview server (as root). A temporary disk made from the latest
# nightly snapshot of production's database disk has been attached. This
# starts a throwaway Postgres on it, dumps the production database, replaces
# the branch's preview database with it, and unmounts. Production itself is
# never touched.
# Usage: preview-restore.sh <slug> <volume-id>
set -euo pipefail

SLUG="${1:?slug required}"
VOL="${2:?volume id required}"
DB="preview_${SLUG//-/_}"
DEV="/dev/disk/by-id/nvme-Amazon_Elastic_Block_Store_${VOL//-/}"
MNT=/mnt/prod-copy
SOCK=/tmp/prod-copy-sock
DUMP=/tmp/prod-copy.dump

for i in $(seq 1 60); do [ -e "$DEV" ] && break; sleep 2; done
[ -e "$DEV" ] || { echo "Copy disk $VOL never appeared"; exit 1; }

mkdir -p "$MNT" "$SOCK"
mount "$DEV" "$MNT"

PGDIR=$(ls -d "$MNT"/pg* 2>/dev/null | sort -V | tail -1 || true)
[ -n "$PGDIR" ] || { umount "$MNT"; echo "No Postgres data found on the production copy"; exit 1; }
PGV="${PGDIR##*/pg}"
BIN="/usr/lib/postgresql/$PGV/bin"

cleanup() {
  sudo -u postgres "$BIN/pg_ctl" -D "$PGDIR" -m fast stop >/dev/null 2>&1 || true
  umount "$MNT" 2>/dev/null || true
  rm -f "$DUMP"
}
trap cleanup EXIT

[ -x "$BIN/pg_ctl" ] || { echo "Production uses Postgres $PGV, which isn't installed here"; exit 1; }

echo "=== Starting a temporary copy of production's database (Postgres $PGV) ==="
chown -R postgres:postgres "$PGDIR" "$SOCK"
rm -f "$PGDIR/postmaster.pid"
sudo -u postgres "$BIN/pg_ctl" -D "$PGDIR" -w -t 600 -l /tmp/prod-copy.log \
  -o "-p 5433 -c listen_addresses='' -c unix_socket_directories=$SOCK -c archive_mode=off" start

echo "=== Dumping ==="
sudo -u postgres "$BIN/pg_dump" -h "$SOCK" -p 5433 -Fc nerdcred > "$DUMP"
chmod 644 "$DUMP"
ls -lh "$DUMP"

echo "=== Replacing $DB with the production copy ==="
sudo -u ubuntu dropdb --force --if-exists "$DB"
sudo -u ubuntu createdb "$DB"
sudo -u ubuntu pg_restore -h /var/run/postgresql -d "$DB" --no-owner --no-acl "$DUMP"

sudo -u ubuntu -H pm2 restart "preview-$SLUG" --update-env >/dev/null 2>&1 || true
echo "Preview database $DB now holds a copy of production"
