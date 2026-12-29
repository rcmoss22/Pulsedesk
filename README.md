# PulseDesk

PulseDesk is a working name for a local, mobile-first short-video publication and a private operations console. This repository is a demo build. It is not a public launch.

## What runs locally

- Public site with original demo explainers, a simulation banner, consent choices and a real H.264 watch-page video.
- Studio console with seeded trends, review, partners, settings and a growth fixture.
- Demo mode uses synthetic sources, fake AI, fake publishing and simulated reporting. Those figures are labelled as simulations.

## Bootstrap

Requirements: Node 22+, pnpm, PostgreSQL, Redis, FFmpeg, and MinIO or Docker.

```bash
pnpm bootstrap
pnpm --filter @pulsedesk/web dev
```

In a second terminal:

```bash
pnpm --filter @pulsedesk/worker dev
```

Reset the demo database and seed:

```bash
pnpm reset
```

`pnpm bootstrap` copies `.env.example` to `.env` when needed, applies migrations and seeds. Local demo sign-in:

- Owner: `owner@pulsedesk.local` / `demo-owner-local`
- Editor: `editor@pulsedesk.local` / `demo-editor-local`
- Analyst: `analyst@pulsedesk.local` / `demo-analyst-local`

These accounts work only in local demo mode. They are not production secrets.

## Walkthrough

1. Open `http://127.0.0.1:3000` and confirm the simulation banner.
2. Open the USB-C watch page and play the vertical video with captions.
3. Sign in to Studio, review the ranked topics, and open the follow-up draft.
4. Open Growth and read the fixture contribution: £4 site + £3 direct = £7.
5. Try `/go/kettle01?url=https://evil.example` and confirm it is rejected.

## Live capabilities

RSS, YouTube discovery and OpenAI structured output stay disabled until the owner supplies configuration. Paid calls, auto-publish and external posting default to off. See `docs/CONNECTORS.md`, `docs/GROWTH.md`, `RAILWAY_SETUP.md` and `LAUNCH_CHECKLIST.md`.

This repository is not a live or revenue-generating business.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm acceptance
```
