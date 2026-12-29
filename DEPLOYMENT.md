# Deployment

Do not deploy publicly, merge to `main`, or turn on paid calls without owner approval.

## Modes

| Mode | `PULSEDESK_MODE` | Purpose |
| --- | --- | --- |
| Local demo | `local_demo` | Seeded demo, fixture AI, local media fallback |
| Private staging | `private_staging` | HTTPS staging, no public advertising, no demo accounts |
| Live monitoring | `live_monitoring` | Authorised ingestion and reporting only |
| Supervised production | `supervised_production` | Preparation and rendering within budget; publication still needs approval |

`DEMO_MODE` must be `false` outside local demo. Demo seeding is refused in every other mode.

## Build and start

```bash
pnpm install --frozen-lockfile
pnpm migrate
pnpm build:web
pnpm build:worker
pnpm start:web
pnpm start:worker
```

The web process listens on `0.0.0.0` and Railway's `PORT`. The worker is a separate process.

## Migrations

Railway pre-deploy command:

```bash
bash scripts/migrate.sh
```

This runs `prisma migrate deploy` only. It never seeds.

## Health

- Liveness: `GET /api/health`
- Readiness: `GET /api/ready`

## Rollback

1. Activate emergency stop in Studio.
2. Redeploy the previous image or commit.
3. Run `bash scripts/migrate.sh` only if that release contains the needed migration.
4. Confirm `/api/ready` and one published watch page.

## Backups

```bash
pg_dump "$DATABASE_URL" > pulsedesk.sql
```

Restore into an empty database, then check `/api/ready`. Object storage keeps media independently of the worker disk.
