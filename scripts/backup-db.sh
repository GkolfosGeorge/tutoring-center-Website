#!/usr/bin/env bash
# Καθημερινό backup: (1) dump της Postgres (Neon) και (2) τα ανεβασμένα PDF -> Google Drive.
# Προϋποθέτει: postgresql-client-18, rclone με ρυθμισμένο remote (βλ. DEPLOY.md).
set -euo pipefail

# Το cron έχει πολύ φτωχό PATH.
PATH="$PATH:/usr/local/bin:/usr/bin:/bin"

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${APP_DIR}/.env"

# Διαβάζουμε μόνο όσες τιμές χρειαζόμαστε, χωρίς να "εκτελούμε" το .env (source):
# χαρακτήρες όπως & ή $ σε τιμές θα χάλαγαν ή θα εκτελούνταν.
env_value() {
  [ -f "$ENV_FILE" ] || return 0
  sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1 | tr -d '\r' | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"
}

DB_URL="${DATABASE_URL_SITE:-$(env_value DATABASE_URL_SITE)}"
UPLOADS="${UPLOAD_DIR:-$(env_value UPLOAD_DIR)}"
UPLOADS="${UPLOADS:-${APP_DIR}/private-uploads}"
HEALTHCHECK_URL="${BACKUP_HEALTHCHECK_URL:-$(env_value BACKUP_HEALTHCHECK_URL)}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/frontistirio}"
RCLONE_REMOTE="${RCLONE_REMOTE:-gdrive-backup:frontistirio-backups}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"

FILENAME="frontistirio-$(date +%Y%m%d-%H%M%S).dump"
FILEPATH="${BACKUP_DIR}/${FILENAME}"

fail() {
  echo "[$(date -Is)] ERROR: $1" >&2
  if [ -n "$HEALTHCHECK_URL" ]; then
    curl -fsS -m 10 "${HEALTHCHECK_URL}/fail" -d "$1" >/dev/null || true
  fi
  exit 1
}

[ -f "$ENV_FILE" ] || fail ".env δεν βρέθηκε στο ${APP_DIR}"
[ -n "$DB_URL" ] || fail "DATABASE_URL_SITE δεν είναι ορισμένο"

umask 077   # τα dumps περιέχουν προσωπικά δεδομένα
mkdir -p "$BACKUP_DIR"

echo "[$(date -Is)] Δημιουργία dump: $FILEPATH"
pg_dump "$DB_URL" -Fc -f "$FILEPATH" || fail "pg_dump απέτυχε"

echo "[$(date -Is)] Ανέβασμα dump στο $RCLONE_REMOTE"
rclone copy "$FILEPATH" "$RCLONE_REMOTE" --quiet || fail "rclone upload του dump απέτυχε (τοπικό αντίγραφο: $FILEPATH)"

if [ -d "$UPLOADS" ]; then
  # copy (όχι sync): ό,τι σβηστεί κατά λάθος από το site παραμένει στο Drive.
  echo "[$(date -Is)] Ανέβασμα αρχείων από $UPLOADS"
  rclone copy "$UPLOADS" "${RCLONE_REMOTE}/uploads" --quiet || fail "rclone upload των αρχείων απέτυχε"
else
  fail "Δεν βρέθηκε ο φάκελος αρχείων: $UPLOADS"
fi

find "$BACKUP_DIR" -name "frontistirio-*.dump" -mtime +"${RETENTION_DAYS}" -delete

echo "[$(date -Is)] Backup ολοκληρώθηκε: $FILENAME"
if [ -n "$HEALTHCHECK_URL" ]; then
  curl -fsS -m 10 "$HEALTHCHECK_URL" >/dev/null || true
fi
