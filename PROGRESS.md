# Progress

## 2026-12-29 — repository inspection

Commands:

- `git status`, `git log`, `git remote -v`
- Read `CURSOR_BUILD_V2.md` in full

Results:

- Branch `main` contains commit `20502c7` and a README only.
- Docker is not installed. PostgreSQL 16, Redis, FFmpeg 6.1.1 and a community MinIO binary were started locally.

## 2026-12-29 — milestones 1 to 4 local slice

Commands:

- `pnpm install`
- `pnpm --filter @pulsedesk/db exec prisma migrate deploy`
- `pnpm exec tsx scripts/seed.ts`
- `pnpm test`
- `pnpm --filter @pulsedesk/web lint`
- `pnpm typecheck`
- `pnpm --filter @pulsedesk/web build`
- `ffprobe` on `data/media/usb-c-wattage-label.mp4`

Results:

- Migration `20261229120000_init` applied.
- Seed rendered local MP4 files. The USB-C watch file probed as H.264, 1080×1920, yuv420p, 24 seconds.
- Unit tests: core 15 passed, media 2 passed, connectors 3 passed, growth 2 passed.
- Web lint passed. Typecheck passed. Production build passed.
- Live YouTube, RSS and OpenAI calls were not run. Those keys and the feed URL are absent. Paid calls stayed off.

Blockers:

- No owner credentials for live ingestion, publishing or merchant settlement.
- Docker Compose was not executed here.

## 2026-12-29 — browser checks

Commands:

- `pnpm --filter @pulsedesk/web start`
- `pnpm --filter @pulsedesk/web exec playwright test`
- `curl` of `/`, `/watch/usb-c-wattage-label`, `/media/usb-c-wattage-label.mp4` and `/go/kettle01?url=https://evil.example`

Results:

- Playwright: 4 passed. Home banner, 360px watch page, open-redirect rejection and private studio redirect.
- Watch-page MP4 response was `video/mp4`.
- Open redirect returned 400.

Not run live:

- YouTube, RSS and OpenAI calls.
- External publishing.
- Paid calls.

## 2026-12-29 — production infrastructure and fixture pipeline

Commands:

- `bash scripts/migrate.sh`
- `pnpm test`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm --filter @pulsedesk/web build`
- `pnpm acceptance`
- `bash scripts/scan-secrets.sh`
- `curl` of `/api/health`, `/api/ready`, published media, unpublished media and the fixture watch page
- Worker stop and restart, then media playback again

Results:

- Offer-approval migration applied. Demo seed refused when `DEMO_MODE=false`.
- Unit tests passed, including runtime validation, recorded fixtures and unknown-job rejection.
- Production web build passed. Web start binds `0.0.0.0` and `PORT`.
- Acceptance fixture workflow passed from recorded trend signal through labelled revenue import.
- Published fixture MP4 played from object storage after the worker stopped and after it restarted.
- Unpublished `usb-c-follow-up.mp4` returned 404 without a session.
- Secret scan found no live-looking secrets in tracked files.
- Business is not live and is not revenue-generating.

Acceptance:

| Step | Result |
| --- | --- |
| Unknown job fails | pass |
| Authorised trend signal | pass, recorded RSS and YouTube fixtures |
| Trend scoring and opportunity selection | pass |
| Researched script | pass, recorded research fixture |
| Policy review | pass |
| Real rendered video | pass, H.264 1080×1920 |
| Durable object storage | pass, checksum matched |
| Approved site publication | pass, fixture approval |
| SEO metadata | pass |
| Affiliate destination | pass, stored demo offer |
| Conversion import | pass, simulated |
| Verified revenue reporting | pass, labelled simulated £2.50 fixture |
| Worker restart recovery | pass |
| Live YouTube call | not-run |
| Live OpenAI call | not-run |
| Live RSS fetch | not-run |
| External publishing | not-run |
| Live merchant settlement | not-run |
| Docker Compose build | not-run, Docker is not installed |

## Remaining tasks

1. Owner supplies Railway approval before any paid infrastructure is created.
2. Owner supplies `OWNER_EMAIL`, `OWNER_PASSWORD`, `SESSION_SECRET`, private `DATABASE_URL`, `REDIS_URL` and R2 credentials for private staging.
3. Connect an identity provider with MFA before a shared or public launch.
4. Owner supplies an approved `RSS_FEED_URL` before live RSS ingestion.
5. Owner supplies `YOUTUBE_API_KEY` and quota permission before live discovery.
6. Owner supplies `OPENAI_API_KEY` and a positive daily budget before paid generation.
7. Verify merchant feeds, commission reports, refunds and reversals before treating revenue as real.
8. Keep advertising slots disabled until owner approval.
9. Keep external publishing disabled until a posting adapter is verified.
10. Run Docker Compose on a machine with Docker.
11. Run a backup and restore drill on staging.
12. Review dependency audit findings before a public launch. Vitest was bumped from 3.2.4 to 3.2.6. Remaining advisories include Tinypool through Vitest 3.2, plus transitive PostCSS, Zod, Prisma and Effect findings. Production images do not start the Vitest UI server.
13. Do not merge pull request #1 or deploy publicly without owner approval.

Next task:

- Wait for owner credentials and staging approval. Do not claim the business is live.
