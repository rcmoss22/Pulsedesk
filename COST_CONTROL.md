# Cost control

Defaults keep spend at zero.

| Control | Default | Effect |
| --- | --- | --- |
| `PAID_CALLS_ENABLED` | `false` | No OpenAI calls |
| `DAILY_BUDGET_GBP` | `0` | Paid calls cannot start |
| `ALLOW_YOUTUBE_QUOTA` | `false` | No YouTube quota use |
| `MAX_DRAFTS_PER_DAY` | `5` | Caps automated drafts |
| `MAX_RENDERS_PER_DAY` | `3` | Caps renders |
| `AUTO_PUBLISH` | `false` | No automatic publication |
| `EXTERNAL_POSTING_ENABLED` | `false` | No external posts |
| `ADS_ENABLED` | `false` | No advertising slots |

Emergency stop suspends new paid generation and external publishing immediately.

Recorded fixtures are used while credentials or spending permission are missing. A successful fixture run is not a live commercial integration.

Do not raise these limits, create Railway resources, or enable ads without owner approval.
