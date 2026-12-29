# Operations

## Daily

1. Check `/api/health` for a fresh worker heartbeat.
2. Check Studio settings for emergency stop, connector setup messages and failed jobs.
3. Review drafts before any publication.
4. Treat fixture revenue as labelled simulation, not income.

## Emergency stop

Studio settings can activate the stop. New paid generation and external publishing then fail. Clear the stop only after the incident is recorded.

## Queues

The worker writes `queue_health` and `worker_heartbeat` settings. Overlapping reconciliation is blocked with a Redis lock. On restart, incomplete jobs are requeued.

## Media

Approved videos, posters and captions are served by the web service from object storage. A worker restart must not remove playback of already uploaded files.

## Alerts

Failed jobs write an audit event with action `job_failed`. Watch those events and `/api/health`.

## What operators must not do

- Seed a production database
- Enable external posting without a verified adapter
- Treat simulated conversions as settled commission
