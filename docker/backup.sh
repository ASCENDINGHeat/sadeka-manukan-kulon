#!/bin/sh
set -eu

STAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_DIR="/backups"
RETENTION="${BACKUP_RETENTION_DAYS:-14}"

mkdir -p "${BACKUP_DIR}"

echo "[backup] Starting PostgreSQL dump at ${STAMP}..."
pg_dump --format=custom --file="${BACKUP_DIR}/db-${STAMP}.dump"

if [ -d "/app/storage" ]; then
  echo "[backup] Archiving private storage..."
  tar -czf "${BACKUP_DIR}/files-${STAMP}.tar.gz" -C /app storage
fi

echo "[backup] Pruning backups older than ${RETENTION} days..."
find "${BACKUP_DIR}" -type f \( -name "db-*.dump" -o -name "files-*.tar.gz" \) -mtime "+${RETENTION}" -delete

echo "[backup] Completed successfully."
