# Official viewing platforms and guides by country

Owns `lib/officialWatchDirectory.ts` in full. The small `/watch` UI adapter and existing match-confirmation modules remain separate.

## Purpose

Offer useful links to publishers' own platforms and organizers' own viewing guides. Directory membership is not evidence that a platform shows a particular match, holds current rights, or is available to a visitor.

## Domain decisions

- R1: The catalogue contains only manually reviewed HTTPS destinations published by the platform or sporting organizer itself. No mirror, search engine, affiliate URL, unofficial stream or subscription price belongs to this catalogue.
- R2: `AR`, `FR`, `GB`, `US` and `IT` are navigation audiences, not an assertion of rights or service availability. An entry with no country codes is an international source to consult, not a globally available stream.
- R3: Every returned entry has `matchAvailability: "unverified"`, including an entry associated with the selected country. The module takes no match or competition input and never calls or supplies the confirmed-broadcast lookup.
- R4: Every entry has its original source URL and an explicit UTC `checkedAt` for the editorial review of that source. This timestamp is not a live HTTP check, an event verification time or a guarantee that a destination still responds.
- R5: Trim and uppercase the optional country input. Return entries for that known country plus international entries, preserving catalogue order. Missing, blank, `other` and unknown countries return only international entries.
- R6: Return fresh entry objects and country arrays so a consumer cannot mutate the canonical catalogue. Do not perform HTTP requests, geolocation, local storage, analytics or any other side effect.
- R7: The viewing surface offers only official publishers and match confirmations. Retire the superseded third-party streaming alternatives and their sections. Directory entries remain unverified for any particular match.

## Public contract

`getOfficialWatchDirectory(country?: string | null): OfficialWatchEntry[]`

Each record has:

- `id: string`: stable unique identifier.
- `name: string`: publisher/platform name, without an availability claim.
- `kind: "platform" | "official-directory"`: destination category.
- `href: string`: reviewed official HTTPS destination, no credentials or tracking parameters.
- `countries: string[]`: zero or more supported uppercase navigation country codes; empty means international source.
- `sourceUrl: string`: official HTTPS source establishing the destination's identity.
- `checkedAt: string`: ISO-8601 UTC time of editorial source review.
- `matchAvailability: "unverified"`: always this literal value.

The module exports no mutable catalogue. It does not infer a default country or fetch a source at runtime.

## Initial reviewed catalogue

Source pages were reviewed on 1 December 2026 UTC. They establish publisher identity and a useful viewing destination, not event availability.

| Audience | Name | Kind | Destination | Source |
| --- | --- | --- | --- | --- |
| AR | Disney+ | platform | https://www.disneyplus.com/es-ar | Same official page |
| FR | CANAL+ | platform | https://www.canalplus.com/sport/rugby | Same official page |
| GB | TNT Sports | official-directory | https://www.tntsports.co.uk/rugby/ | Same official page |
| US | Peacock | platform | https://www.peacocktv.com/sports/rugby | Same official page |
| IT | NOW | platform | https://www.nowtv.it/sport | Same official page |
| International | RugbyPass TV | platform | https://rugbypass.tv/ | https://info.rugbypass.tv/faqs/ |
| International | Rugby Europe TV | platform | https://www.rugbyeurope.eu/rugby-europe-tv | Same official page |
| International | Six Nations | official-directory | https://www.sixnationsrugby.com/en/where-to-watch/m6n | Same official page |

## Legacy UI integration

`app/components/OfficialWatchDirectory.tsx` is the official directory rendered below the verified match-guide link on `/watch`. It uses the existing five-country/other preference without expanding the hook. The selected country displays its regional rows followed by international source rows. "Other countries" displays international sources only.

Use compact existing `rn-panel`, `rn-directory-row` and source-note styling. Show a clear ES/EN/FR/IT notice that this directory does not confirm a match in the selected country, category labels for platforms versus official guides, and source-review dates beside source links. Source dates describe editorial review only. Links open in a new tab with `noopener noreferrer`. No click tracking is added.

## Dependencies

None. Country preference and language hooks are UI adapter concerns, not runtime dependencies of this pure module.

## Verification

The unverified status text remains legible on its warning background in every theme, with a text contrast ratio of at least 4.5:1. The directory's muted small-text styling must not override the warning text color.

- Native tests check each country's exact regional ID, international-only fallbacks, stable ordering, no duplicate IDs, safe official URL hosts, dated sources and literal unverified availability.
- Mutation tests check that returned records/arrays cannot alter subsequent calls.
- `/watch` is exercised locally in desktop and mobile layouts when browser control is available, including a country change and the absence of previously listed unofficial external alternatives.
