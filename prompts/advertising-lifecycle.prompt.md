# Advertising delivery lifecycle

Owns `lib/advertisingLifecycle.ts` in full. The existing React placement remains a thin, unowned browser adapter.

## Dependencies

None.

## Purpose

A reader who opens RugbyNOW on a narrow screen and later widens it must still be able to receive the sidebar ad. Waiting for visibility is not a failed ad request. Keep empty inventory collapsed after an actual failure without creating sample ads, refreshing Google inventory, or measuring ad clicks.

## Public contract

- `AdDeliveryStatus` is `waiting | requested | filled | unfilled | unfill-optimized | timeout | error | unavailable`.
- `AdLifecycle` contains `delivery: AdDeliveryStatus` and `requested: boolean`.
- `AdLifecycleEvent` is one of `request` with `visible: boolean` and `width: number` (CSS pixels), `status` with `value: string | null`, or `timeout`, `error`, `unavailable` without extra fields.
- `initialAdLifecycle(): AdLifecycle` returns `{delivery: "waiting", requested: false}`.
- `transitionAdLifecycle(state: AdLifecycle, event: AdLifecycleEvent): AdLifecycle` returns the next state without mutating its arguments.
- `isAdPlacementHidden(status: AdDeliveryStatus): boolean` tells the browser adapter whether to collapse the section.

## Domain decisions

1. A request is permitted only once per placement mount, with a visible element and a finite width of at least 100 pixels. An accepted request returns `requested: true` and delivery `requested`. A refused request preserves the complete state.
2. The adapter starts its 12-second timer only after attempting that accepted request. Timeout changes delivery only while delivery is `requested`; a waiting, filled or already resolved placement cannot time out.
3. Only Google's documented `filled`, `unfilled`, and `unfill-optimized` attribute values change delivery through a status event, and only after a request. Unknown, missing and empty values preserve state.
4. A late documented status can resolve an earlier timeout or request error, without enabling a second request. `unfill-optimized` is a Google delivery state, not fabricated inventory.
5. An adapter error sets delivery `error`; invalid configuration or local development sets `unavailable`. Neither resets the request flag.
6. Collapse `unfilled`, `timeout`, `error`, and `unavailable`; keep `waiting`, `requested`, `filled`, and `unfill-optimized` available for layout and observation.
7. There are no clocks, network calls, storage, browser globals or side effects in this module. Source statuses do not manufacture impressions or income.

## Browser integration

The browser adapter observes visibility, size and Google's status attribute; it queues at most one request, cleans up observers and timers on unmount, retains its observer after timeout for late delivery, and does not render a house creative. If React reattaches an effect for the same mount, restore observation and the remaining original delivery deadline without another request. The existing `data-delivery` diagnostic attribute reports the local lifecycle status. AdSense account approval, consent configuration, inventory and actual delivery remain external facts.

Google documents the three recognized attribute values and warns that initially hidden inventory may not request an ad: [AdSense: data-ad-status](https://support.google.com/adsense/answer/10762946?hl=en), checked 2026-12-01. This contract does not establish account approval or regional consent.

## Verification

Native tests exercise the real placement effect with controlled DOM/timer boundaries and an exhaustive finite transition grid against this module. A separate local browser check verifies narrow-screen waiting followed by expansion; this does not prove real Google delivery.


## Unapproved site configuration

Ownership verification is independent of authorization to serve ads. Keep the AdSense meta tag and ads.txt authorized seller entry. The current published state is not-approved, exposed through data-adsense-status and hidden placement diagnostics. Unapproved routes do not render an ad SDK loader or ad inventory, install an ad observer or push an adsbygoogle request. This applies to current and legacy placements regardless of site analytics consent or slot configuration. Coverage for the dormant lifecycle keeps exercising real observer logic in a controlled harness. Browser tests count attempted provider HTTP requests and queue pushes, wait through the prior timeout and resize. A future authorized delivery change requires Google Ready status and applicable consent through a certified CMP; analytics consent is separate. No integration or service activation in this change.
