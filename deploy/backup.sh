#!/bin/sh
# Nightly backup, run by the "backup" container (see docker-compose.prod.yml).
#  - Database: a full dump every day, kept for BACKUP_KEEP_DAYS days (small: a few MB).
#  - Photos:   mirrored into backups/photos. Each photo has a unique name and never changes,
#              so only new photos are copied - the backup does not grow by a full copy each day.
set -eu
KEEP="${BACKUP_KEEP_DAYS:-14}"

mirror() {
  (cd "$1" && find . -type f) | while IFS= read -r f; do
    [ -e "$2/$f" ] || { mkdir -p "$2/$(dirname "$f")" && cp -p "$1/$f" "$2/$f"; }
  done
}

# give the backend time to create/upgrade the tables before the first backup
sleep "${BACKUP_FIRST_DELAY:-600}"
while true; do
  STAMP=$(date +%Y-%m-%d_%H%M)
  echo "[backup] $STAMP starting"
  pg_dump -h db -U prabha -d prabha -Fc -f "/backups/db_$STAMP.dump" && echo "[backup] database saved"
  mkdir -p /backups/photos
  mirror /uploads /backups/photos && echo "[backup] photos mirrored ($(du -sh /backups/photos | cut -f1))"
  find /backups -maxdepth 1 -type f -name 'db_*.dump' -mtime +"$KEEP" -delete
  sleep 86400
done
