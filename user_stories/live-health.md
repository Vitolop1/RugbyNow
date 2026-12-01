# Entender la salud real del monitor de vivo

As a RugbyNOW operator, I want to inspect the live monitor's health, so that I can
distinguish an executing scheduler from observed sources and verified results.

## Acceptance criteria

1. GET `/api/live-monitor` preserves "report" and "delayed" and shows separate scheduler, source and production health with Cache-Control "no-store".
2. A recent idle heartbeat shows a healthy scheduler and no source read; production remains "not-verified".
3. A recent observed or failed source report distinguishes "observed" from "failed" without claiming production results were verified.
4. A heartbeat older than three minutes shows a stalled scheduler and stale source information; exactly three minutes remains healthy.
5. Missing, invalid or future heartbeat times show unavailable health instead of a healthy service.
6. An unreadable or malformed report remains inspectable as unavailable; even a report claiming production writes cannot establish verified results.

## What must not change

- Reading the monitor never changes match scores, clocks or statuses.
- A shadow monitor or an idle run never proves the production result feed.
