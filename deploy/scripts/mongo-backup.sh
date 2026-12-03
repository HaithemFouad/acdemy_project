#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/hra_admin_v2_${TIMESTAMP}.archive.gz"

mkdir -p "${BACKUP_DIR}"
docker compose exec -T mongo mongodump --db hra_admin_v2 --archive --gzip > "${OUT_FILE}"
echo "Backup created: ${OUT_FILE}"
