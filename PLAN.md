# PulseDesk implementation plan

Working name only. Sections 10–16 are part of the first working slice, not a later backlog.

## Milestone 1 — Scaffold and demo surfaces

- [x] pnpm TypeScript monorepo with pinned lockfile
- [x] Prisma migrations for the section 4 and section 14 entities
- [x] Demo authentication, seeded dashboard data, responsive public site
- [x] One bootstrap command and one reset command
- [x] Three fictional topics across three simulated sources, with baseline history, accelerating and declining patterns, plus one risky topic
- [x] Persistent simulation banner
- [x] Consent schemas and boundaries

## Milestone 2 — Vertical slice

- [x] Replay signals, score, fixture-evidence draft, policy check
- [x] Real local FFmpeg MP4, human approval, public watch page
- [x] Approved test link and simulated revenue report
- [x] Seeded trend through searchable watch page, tagged social package, short MP4, permitted merchant click and fixture settlement
- [x] Five-minute owner walkthrough

## Milestone 3 — Authorised ingestion

- [x] RSS/Atom adapter with conditional requests
- [x] YouTube public discovery adapter, disabled without a key
- [x] Structured-output OpenAI adapter, disabled without a key and with paid calls off
- [x] Reaction analysis, quota controls, source health
- [x] Recorded sanitised responses tested without live credentials
- [x] Untested integrations marked clearly

## Milestone 4 — Partners, consent, reporting, controls

- [x] Partner management, consent panel, reporting, export
- [x] Posting adapters remain off; ZIP export for unsupported channels
- [x] Kill switch
- [x] Accessibility, security and deployment notes
- [x] Section 9 and section 16 acceptance checks that can run without owner credentials

## Checks before declaring the slice usable

- [x] lint, typecheck, unit tests, production build
- [x] Real MP4 decode at 1080×1920 H.264
- [x] Desktop home and 360px watch page
- [x] PROGRESS.md records commands, results, blockers and the next task

## Production completion still blocked on the owner

- [x] Production Dockerfiles, migrate-only deploy step, worker jobs, object storage serving, CI without auto-deploy
- [ ] Private Railway staging after owner approval
- [ ] Live RSS, YouTube and OpenAI calls after credentials and spend permission
- [ ] MFA identity provider
- [ ] Verified merchant settlement
- [ ] Public launch
