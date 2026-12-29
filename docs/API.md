# API

Base URL for local demo: `http://127.0.0.1:3000`.

## Public

`GET /api/health`  
`200 {"ok":true,"demo":true}`

`POST /api/events`  
Requires analytics consent.  
Request: `{"eventId":"evt_123456","kind":"start","consentState":"analytics","anonymousCampaignCode":"usb_c_demo"}`  
`403` without consent. `429` when rate limited. `400` for invalid input.

`GET /go/[code]`  
Temporary redirect to the stored HTTPS destination.  
`400` if a target parameter is present. `410` if the offer is missing, expired or disabled.

`GET /media/[file]`  
Serves a published local render, poster or caption file.

## Studio

Studio routes require the `pd_session` cookie. Analysts can read aggregates. Editors can approve. Only owners change global controls.

`POST /api/auth/login` local demo only. `403` outside demo mode.

`POST /api/studio/approve` returns `409` for a stale version and `423` during emergency stop.

`GET /api/studio/stream` server-sent events for a signed-in user.

`GET /api/admin/growth/funnel` returns the simulated fixture funnel.

`GET /api/admin/growth/export` returns aggregate CSV with formula-injection protection.

`POST /api/webhooks/listening` requires `WEBHOOK_SIGNING_SECRET`, a timestamp and a signature. Duplicate ids are rejected.
