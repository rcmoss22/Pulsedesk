# Decisions

## Product

- PulseDesk is a working name. Public copy does not claim a cleared brand or legal compliance.
- The repository started with only a README titled Pulsedesk. This build adds the application. The aurum-sentinel repository and its pull request are out of scope and were not modified.
- Demo market is United Kingdom, `en-GB`, GBP. Timestamps are stored in UTC. Reports format dates in Europe/London.

## Stack pins

- Next.js 15.5.31, React 19.2.9, Prisma 6.19.3, Zod 3.25.76 and Tailwind CSS 4.3.5 are pinned because they are mutually compatible. Next.js 16 and Prisma 8 were current on npm at build time; Prisma 8 replaces the query client used by this slice, and Next.js 15 is the maintenance line that matches the pinned React and ESLint config.
- TypeScript 5.9.3. Node 24 is the runtime in this environment; packages target Node 22+.

## Local services

- Docker Compose describes PostgreSQL, Redis, MinIO, web and worker. This build environment has no Docker daemon, so bootstrap starts the same services from local packages and a MinIO binary when Docker is unavailable.
- The current MinIO download is AIStor and refused S3 operations without a license. This build did not buy a license. Local object storage uses the last community GitHub binary, `RELEASE.2025-09-07T16-13-09Z`. Compose references that community release tag.
- Rendered media is written to private object storage and also mirrored under a server media root so the watch page can play the file without exposing bucket credentials.
- Production web and worker images use Node 22. The web process binds `0.0.0.0` and `PORT`. Migrations run with `scripts/migrate.sh` and never seed.
- Outside local demo, the website reads approved media from S3-compatible storage so playback does not depend on the worker disk.
- Owner password sign-in is the staging path until an identity provider with MFA is connected. Demo accounts stay local-only.

## Demo and live mode

- `DEMO_MODE=true` is the local default. Every public and studio screen shows a simulation banner. Reporting, AI and publishing are labelled as simulations.
- Demo sign-in accepts only the seeded local accounts and only when `DEMO_MODE=true` and the process is not production. Production refuses demo credentials, fixture connectors and unsigned callbacks.
- Missing `OPENAI_API_KEY`, `YOUTUBE_API_KEY` or `RSS_FEED_URL` disables that capability with a setup message. Live mode never substitutes fixtures.
- `PAID_CALLS_ENABLED=false`, `DAILY_BUDGET_GBP=0`, `AUTO_PUBLISH=false` and `EXTERNAL_POSTING_ENABLED=false` remain the defaults. No paid API calls are made by tests or by this build.

## External APIs checked on 2026-12-29

- OpenAI Chat Completions structured outputs: `POST https://api.openai.com/v1/chat/completions` with `response_format.type = json_schema`. Documented at https://developers.openai.com/api/docs/guides/structured-outputs. Model id stays configurable; the documented starting model name is `gpt-6.3-astra`. Not called, because no owner key was provided and paid calls are disabled.
- YouTube Data API `search.list`: `GET https://youtube.googleapis.com/youtube/v3/search` with an API key for public data. Documented at https://developers.google.com/youtube/v3/docs/search/list and https://developers.google.com/youtube/data/guides/authentication. Default quota notes 100 `search.list` calls per day. Not called live.
- RSS/Atom uses ordinary HTTP conditional requests (`If-None-Match`, `If-Modified-Since`). No owner-approved feed URL was provided, so live ingestion stays disabled.
- Other social platforms are documented in `docs/CONNECTORS.md` as not integrated. Official posting and analytics endpoints were not treated as verified for this build.

## Editorial and commercial rules

- Watch pages never autoplay with sound, never interstitial, and never redirect automatically.
- `/go/[code]` resolves only a stored approved HTTPS destination. Query parameters cannot choose the target.
- Growth replay uses the section 16 fixture: site contribution £4, direct contribution £3, total £7, with no significance claim.
- Sensitive demo topic “unverified battery swelling reports” is held for specialist review and is not monetised.
