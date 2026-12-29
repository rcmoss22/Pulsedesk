# Launch checklist

The business is not live and is not revenue-generating until the owner verifies real integrations.

## Before any shared deploy

- [ ] Owner approves private staging
- [ ] `PULSEDESK_MODE` is not `local_demo`
- [ ] `DEMO_MODE=false`
- [ ] Demo passwords removed
- [ ] `SESSION_SECRET` replaced
- [ ] Owner email and password set
- [ ] HTTPS `APP_ORIGIN`
- [ ] Private Postgres and Redis
- [ ] R2 or other S3-compatible bucket
- [ ] `bash scripts/migrate.sh` only, no seed
- [ ] `/api/ready` returns ok
- [ ] Demo sign-in refused
- [ ] Unpublished media returns 404 to the public

## Before paid or public operation

- [ ] Identity provider with MFA, or a documented owner decision to defer it
- [ ] RSS terms reviewed
- [ ] YouTube key and quota approval
- [ ] OpenAI key and daily budget
- [ ] Merchant terms and commission reports
- [ ] Advertising slots still off until approved
- [ ] External posting still off
- [ ] Backup restored once
- [ ] Emergency stop tested

## Not done by this build

- Public production deploy
- Pull request merge
- Live revenue
- Automatic paid infrastructure
