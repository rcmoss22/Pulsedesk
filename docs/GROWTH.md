# Growth

## Owner setup

1. Keep `DEMO_MODE=true` until live sources, consent review and merchant terms are ready.
2. Leave `PAID_CALLS_ENABLED=false` and `DAILY_BUDGET_GBP=0`.
3. Add an approved merchant host in Studio only after the destination, disclosure and region have been reviewed.
4. Configure a consent review before loading any advertising tag. Optional purposes default to off.
5. Import Search Console, Bing or CSV data only from an authorised export. Do not scrape restricted results.

## Channel capability matrix

| Channel | Link support | Current state |
| --- | --- | --- |
| Site watch page | Canonical URL | Live locally |
| YouTube | Do not assume Shorts captions are clickable | Export package only |
| TikTok | Profile or product link only where the account permits | Export only |
| Instagram Reels | Supported profile or product link | Export only |
| Facebook Reels | Supported link surfaces only | Export only |
| Pinterest | Relevant URL on a useful visual | Export only |
| X, Threads, Reddit | Standalone answer; promotion only where rules allow | Export only |

`/links/[channel]` is a noindex directory with explicit buttons. It does not redirect.

## Metric dictionary

- Site landing: a visit to this domain.
- Direct merchant click: a visit that never lands here. It is not a site visit.
- Completion rate: completions divided by starts. N/A if starts are missing or zero.
- Page RPM: confirmed display earnings divided by eligible pageviews, times 1000. N/A if the denominator is missing or zero.
- Contribution: confirmed revenue minus attributable generation, rendering, traffic and infrastructure costs.
- Fixture replay: 1,000 comparable impressions. Site contribution £4. Direct contribution £3. Total £7. No significance claim.

## Consent inventory

| Purpose | Default | Storage |
| --- | --- | --- |
| Necessary | On | `pd_consent`, 180 days |
| Analytics | Off | First-party event after permission |
| Advertising | Off | No ad tag loads in this build |

Reject and accept are both single actions. Declining still allows reading and navigation.

## Test evidence

Unit tests cover the section 16 replay, signed URL preservation, consent defaults, CSV formula protection and open-redirect rejection. The growth page labels the figures as a fixture.

## Five-minute walkthrough

1. Read the home-page simulation banner.
2. Play `/watch/usb-c-wattage-label`.
3. Open `/links/youtube` and choose an explicit button.
4. Sign in and open `/admin/growth`.
5. Confirm direct route site visits are zero and the total is £7.
