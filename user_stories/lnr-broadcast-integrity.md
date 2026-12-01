# Consultar la transmisión del encuentro programado

As a rugby supporter viewing RugbyNOW in France, I want the TV guide to identify the scheduled match, so that an actual late kickoff does not hide its confirmed broadcaster.

## Acceptance criteria

1. In the agenda and competition TV guide, Montauban-Oyonnax scheduled for 22 October 2026 at 19:00 UTC resolves to "CANAL+ SPORT" when the official source records an actual first-period start at 19:04:18 UTC.
2. A different viewing country, opponent or scheduled instant does not receive that confirmation; a source without a published schedule remains unconfirmed.
3. A valid complete official round with no confirmed channels removes its previous confirmations while preserving other rounds, editions and competitions.
4. An unavailable, incomplete or inconsistent official source leaves previously stored confirmations unchanged.

## What must not change

- Match scores, clocks, statuses, country selection and existing historical source data stay unchanged by this work.
- No broadcast is confirmed by a nearby timestamp, a similar club name or competition-wide rights.
