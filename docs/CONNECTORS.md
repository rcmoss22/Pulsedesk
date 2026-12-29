# Connectors

Checked 2026-12-29. A platform name in settings is not an integration.

| Platform | Public discovery | Owned analytics | Posting | Docs | Status |
| --- | --- | --- | --- | --- | --- |
| RSS/Atom | Owner-approved feed, conditional GET | No | No | HTTP conditional requests | Adapter present, no feed URL configured |
| YouTube | `search.list` with API key | OAuth, not built | OAuth upload, not built | https://developers.google.com/youtube/v3/docs/search/list | Adapter present, untested live |
| Reddit | Not integrated | Not integrated | Not integrated | Unverified for this build | Unsupported |
| X | Not integrated | Not integrated | Not integrated | Unverified for this build | Unsupported |
| TikTok | Not integrated | Not integrated | Export only | Unverified for this build | Unsupported |
| Instagram | Not integrated | Not integrated | Export only | Unverified for this build | Unsupported |
| Facebook | Not integrated | Not integrated | Export only | Unverified for this build | Unsupported |
| Threads | Not integrated | Not integrated | Export only | Unverified for this build | Unsupported |
| Bluesky | Not integrated | Not integrated | Not integrated | Unverified for this build | Unsupported |
| Pinterest | Not integrated | Not integrated | Export only | Unverified for this build | Unsupported |
| LinkedIn | Not integrated | Not integrated | Not integrated | Unverified for this build | Unsupported |
| Google Trends | Not integrated | No | No | Unverified for this build | Unsupported |
| Licensed listening | Signed webhook schema | No | No | Local verifier | Secret not configured |

YouTube default quota notes 100 `search.list` calls per day. Commercial-use rights, app review and retention still need owner confirmation before any live call. RSS discovery is not permission to republish an article.

OpenAI structured output uses `POST https://api.openai.com/v1/chat/completions` with `response_format` `json_schema`, documented at https://developers.openai.com/api/docs/guides/structured-outputs. The model id is `OPENAI_MODEL`. No paid call is made while `PAID_CALLS_ENABLED=false`.
