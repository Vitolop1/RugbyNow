# Fixture day overview screen

Owns app/components/FixtureDayList.tsx in full. Brownfield adapters in home, teams and leagues remain unowned. Purpose: show recorded rugby immediately by full date, with a clear total and an honest way to reveal every available day.

## Dependencies

None. Caller passes validated groups and a row rendering function; the screen never fetches or invents sports data.

## Public screen contract

FixtureDayList receives groups:[{date:string,ids:string[]}], lang:es|en|fr|it, renderFixture:(id:string)=>ReactNode and optional initialDays:number (default5), plus optional renderDay:(ids:string[])=>ReactNode. When supplied renderDay receives the complete supplied ordered IDs of each shown day; otherwise retain renderFixture for each ID. Counts, date headings, focus and pagination remain identical. Each group has a full localized weekday/day/month/year heading and a semantic time with dateTime equal to the supplied date. IDs are rendered through the callback in the supplied order, never reinterpreted as scores or source states.

Show a total of registered fixtures and days. Initially show five complete days; Load more reveals five more days until all supplied IDs are reachable, never silently truncating records. A localized count states what is visible. Loading more keeps keyboard focus on the first newly revealed date heading and announces progress politely. Empty groups render an honest localized no-more-recorded-fixtures message. Preserve count through harmless refreshes; caller keys the component when switching discipline/season/date. Respect reduced motion; no animation is required for browsing.

The offline screen driver scripts/pdd-fixture-timeline.mjs implements render({state}) -> {state,html} using this actual React component rendered on the server; handle_event({state,event}) -> {state,html} accepts event.kind="more" and increments state.visibleDays by5. state contains groups, lang and visibleDays (default5). Dynamic rows are supplied as text IDs by the test adapter, while real browser journeys verify sports-row wiring. No hosted mock screen is used.

## Appearance

![Recorded fixtures layout](views/fixture-overview.ui.svg)

Illustrative, Relational fidelity. The `overview` region contains `date-heading` (full date), `fixtures` (recorded rows), `progress` (visible/total) and `load-more` (Load more). The labels Full date, Recorded fixtures, Visible / total and Load more describe these regions. Use the existing green identity, low-noise borders, clear date contrast, comfortable aligned rows and CSS variables for light/dark. On320/390px headings wrap and the button is at least44px high; no page overflow. Desktop1440/1920 uses the available content region without giant decorative cards. The owning screen styles live in app/components/fixtureDayList.module.css and affect only this component.

## Verification

Real browser checks cover every supplied row after load more, first-screen dates, language/theme changes, keyboard focus and no external advertising requests. Row identity, sports status, favourites and TV links belong to the caller and must remain unchanged.

## Distinct routes
Rugby Hoy at / initially reveals two upcoming days; Agenda at /agenda initially reveals five and opens date exploration. Both retain the exact same complete ordered groups and existing load-more behavior; no row is deleted or unavailable. Agenda canonical is /agenda.
