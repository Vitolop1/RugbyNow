# An ad can wait until its space is visible

As a rugby reader opening the agenda in a narrow window, I want the sidebar to remain eligible for advertising when I widen the window, so that an invisible space is not treated as a failed ad.

## Acceptance criteria

1. When ad delivery is approved, waiting more than 12 seconds before the sidebar becomes visible does not mark it as failed or prevent its first request when the window widens.
2. Repeated visibility and size changes make at most one advertising request for that mounted placement.
3. After an actual request, a 12-second delivery timeout collapses the empty space; a later confirmed filled response restores it without another request.
4. A confirmed empty response or a request error collapses the space; an unknown delivery response does not turn an already filled space into an empty one.

## Rules to check

- An invisible placement has zero requests, even after its waiting period.
- A late response never resets eligibility for a second request.
- No sample creative or revenue is asserted by these checks.
