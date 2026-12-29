#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ ! -f .env ]]; then
  cp .env.example .env
fi
set -a
# shellcheck disable=SC1091
source .env
set +a

mkdir -p data/media data/minio

if ! pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
  if command -v docker >/dev/null 2>&1; then
    docker compose up -d postgres redis minio
  else
    sudo service postgresql start
  fi
fi

if ! redis-cli -u "${REDIS_URL:-redis://127.0.0.1:6379}" ping >/dev/null 2>&1; then
  sudo service redis-server start || true
fi

if ! curl -fsS http://127.0.0.1:9000/minio/health/live >/dev/null 2>&1; then
  if [[ -x /home/ubuntu/bin/minio ]]; then
    MINIO_ROOT_USER="${S3_ACCESS_KEY}" MINIO_ROOT_PASSWORD="${S3_SECRET_KEY}" /home/ubuntu/bin/minio server /tmp/minio-data --address 127.0.0.1:9000 --console-address 127.0.0.1:9001 >/tmp/minio.log 2>&1 &
    sleep 2
  fi
fi

pnpm install
pnpm --filter @pulsedesk/db generate
pnpm --filter @pulsedesk/db exec prisma migrate deploy
pnpm exec tsx scripts/seed.ts

echo "Bootstrap complete. Start the site with: pnpm --filter @pulsedesk/web dev"
echo "Start the worker with: pnpm --filter @pulsedesk/worker dev"
