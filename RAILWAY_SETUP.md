# Railway setup

This is a private staging guide. Do not create paid Railway resources until the owner approves.

## Services

Create four Railway services from this repository. Do not use the public demo accounts.

1. **PostgreSQL** — Railway plugin. Copy the private `DATABASE_URL` into web, worker and the migrate step. Do not expose it publicly.
2. **Redis** — Railway plugin. Copy the private `REDIS_URL`.
3. **Web** — Dockerfile path `Dockerfile.web`. Set the public domain only after staging approval. Health check path `/api/ready`.
4. **Worker** — Dockerfile path `Dockerfile.worker`. No public domain.

## Web variables

- `PORT` is supplied by Railway. The start command already binds `0.0.0.0`.
- `PULSEDESK_MODE=private_staging`
- `DEMO_MODE=false`
- `APP_ORIGIN=https://your-staging-domain`
- `DATABASE_URL` from the Postgres plugin, using the private reference
- `REDIS_URL` from the Redis plugin
- `SESSION_SECRET` at least 32 random characters
- `OWNER_EMAIL` and `OWNER_PASSWORD` for the owner account
- `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` for Cloudflare R2
- `PAID_CALLS_ENABLED=false`
- `DAILY_BUDGET_GBP=0`
- `AUTO_PUBLISH=false`
- `EXTERNAL_POSTING_ENABLED=false`

## Worker variables

Use the same database, Redis, storage and mode values. Add `MEDIA_ROOT=/tmp/pulsedesk-media`. The worker renders to a temporary directory and uploads to object storage.

## Pre-deploy

Set the web and worker pre-deploy command to:

```bash
bash scripts/migrate.sh
```

Never run `pnpm bootstrap` or `scripts/seed.ts` against Railway.

## Storage

Create an R2 bucket. Keep it private. The website serves approved files through `/media/...` after reading the object. Unpublished files require a studio session.

## After first private start

1. Open `/api/ready`.
2. Sign in with the owner account.
3. Confirm demo login is refused.
4. Leave paid calls, ads and external posting off.
