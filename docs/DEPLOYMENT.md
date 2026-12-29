# Deployment and rollback

This build is for local demo use. Do not deploy it publicly without owner authorisation. The production notes also live in `DEPLOYMENT.md`, `RAILWAY_SETUP.md` and `OPERATIONS.md`.

## Local

Use `pnpm bootstrap`, then start web and worker. Docker Compose is provided for machines with Docker.

## Production refusal

Production refuses `DEMO_MODE=true`, demo passwords, fixture connectors and unsigned callbacks. Configure an identity provider before any shared deployment. MFA is not implemented in the local demo sign-in.

## Backup and restore drill

1. `pg_dump "$DATABASE_URL" > /tmp/pulsedesk.sql`
2. Restore into an empty database with `psql`.
3. Confirm `/api/health` and one watch page.

## Rollback

Redeploy the previous image or commit, then run `prisma migrate deploy` only if the previous release includes that migration. Media objects stay private.

## Incident runbook

1. Set emergency stop in Studio settings.
2. Confirm queued publications move to cancelled.
3. Export outstanding external posts. This demo has none, because external posting is off.
4. Record the incident in the audit log.

## Monthly cost worksheet

| Item | Default | Notes |
| --- | --- | --- |
| Paid model calls | £0 | Disabled |
| YouTube quota | 0 calls | No key |
| Rendering | Local CPU | Demo cap 3 renders/day when enabled later |
| Hosting | Local | No public deploy |
