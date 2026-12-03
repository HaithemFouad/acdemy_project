#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <path-to-backup.archive.gz>"
  exit 1
fi

ARCHIVE_FILE="$1"
if [[ ! -f "${ARCHIVE_FILE}" ]]; then
  echo "Backup file not found: ${ARCHIVE_FILE}"
  exit 1
fi

docker compose exec -T mongo mongorestore --archive --gzip --drop < "${ARCHIVE_FILE}"
echo "Restore completed from: ${ARCHIVE_FILE}"
