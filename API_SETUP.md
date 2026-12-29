# API setup

Add secrets in the host dashboard or Railway variables. Do not paste keys into chat, GitHub or the browser bundle.

## RSS

1. Choose a feed whose terms allow your use.
2. Set `RSS_FEED_URL` to that HTTPS URL.
3. The worker fetches with conditional requests and stores only a short permitted excerpt.

Until that URL exists, local demo and the acceptance pipeline use the recorded fixture in `packages/connectors/fixtures/rss.xml`.

## YouTube Data API

1. Create a Google Cloud project.
2. Enable YouTube Data API v3.
3. Create an API key restricted to that API.
4. Set `YOUTUBE_API_KEY`.
5. Leave `ALLOW_YOUTUBE_QUOTA=false` until you approve quota use.

Discovery uses `GET https://youtube.googleapis.com/youtube/v3/search` with `part=snippet` and `type=video`. Posting is not integrated.

## OpenAI

1. Create an API key.
2. Set `OPENAI_API_KEY`.
3. Set `OPENAI_MODEL=gpt-6.3-astra` unless you choose another allowlisted model: `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`.
4. Leave `PAID_CALLS_ENABLED=false` and `DAILY_BUDGET_GBP=0` until you approve spend.

Structured output uses `POST https://api.openai.com/v1/chat/completions` with `response_format.type=json_schema`. Checked against https://developers.openai.com/api/docs/guides/structured-outputs and https://developers.openai.com/api/docs/models/gpt-6.3-astra on 2026-12-29.

## Still disabled

Reddit, X, TikTok, Instagram, Facebook, Threads, Bluesky, Pinterest, LinkedIn, Google Trends and merchant settlement stay off until each integration is verified.

## Webhooks

Set `WEBHOOK_SIGNING_SECRET`. Unsigned callbacks are refused.
