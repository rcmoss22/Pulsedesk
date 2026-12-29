# Security

## Accounts

Local demo accounts work only when `PULSEDESK_MODE=local_demo` and `DEMO_MODE` is not `false`. Other modes refuse those emails. Owner sign-in uses `OWNER_EMAIL` and `OWNER_PASSWORD`. Multifactor identity-provider login is not connected until `OIDC_*` credentials are supplied and verified.

## Sessions

Session cookies are HTTP-only, `SameSite=lax`, and `Secure` when `APP_ORIGIN` is HTTPS. Login is rate limited.

## Administration

`/studio`, `/admin`, `/api/studio` and `/api/admin` require a session. Role checks protect approval, offers, finance import and the emergency stop.

## Webhooks

`/api/webhooks/listening` requires `WEBHOOK_SIGNING_SECRET`, a timestamp and a signature.

## Media

Unpublished videos, posters and captions stay private. Public playback is limited to published creatives.

## Secrets

Never commit `.env`. Never put keys in frontend code or logs. `bash scripts/scan-secrets.sh` checks tracked files for live-looking secrets.

## Production refusal

Outside local demo the process refuses placeholder session secrets, demo passwords, missing storage settings and non-HTTPS origins.
