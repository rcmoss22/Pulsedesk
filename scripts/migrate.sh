#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required for migrations." >&2
  exit 1
fi

if [[ "${DEMO_MODE:-}" == "true" && "${PULSEDESK_MODE:-local_demo}" != "local_demo" ]]; then
  echo "Refusing to migrate with DEMO_MODE=true outside local demo." >&2
  exit 1
fi

pnpm --filter @pulsedesk/db generate
pnpm --filter @pulsedesk/db exec prisma migrate deploy
echo "Migrations applied. Demo seeding was not run."
