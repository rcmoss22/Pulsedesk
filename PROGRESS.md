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

Remaining owner actions:

- Supply approved feed URL, API keys and merchant terms before any live mode.
- Review UK privacy and advertising checklists before a public launch.

Next task:

- Open the pull request for `cursor/pulsedesk-spec-0e9c`.
