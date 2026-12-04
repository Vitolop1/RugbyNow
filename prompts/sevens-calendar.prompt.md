# Verified SVNS venue calendar

Owns lib/sevensCalendar.ts and app/components/SevensCalendar.tsx in full. Leagues directory and server page are surgical legacy integration: retain existing competitions, following, search, errors, metadata and navigation.

Read the reviewed competition catalog, never raw discovered leads. Expose only complete, unique SVNS venue records with explicit consecutive-year edition, real civil dates, both published genders, safe official reference and CC BY-SA attribution. Invalid or duplicate input fails closed without mutation. No fixtures, team assignment, kickoff, results, groups, standings or live state are inferred from venue dates. Existing seasons labelled 2026 must not be relabelled 2026/2027.

The competition directory renders this calendar in initial HTML. Compute a reference civil date once on the server, pass it to the client, and keep requested locale dates in UTC so date-only records do not shift with browser timezone. Select the next dated venue by end date; do not call past windows completed sporting events. Offer a compact upcoming venue and an accessible native disclosure containing the filtered whole calendar. Search matches original and localized city names and venue; all four languages and three themes remain readable without overflow. Source/attribution links stay visible. The rest of the competition directory remains functional. No new network request, account, paid service, advertising request, credential or production write.

Verify actual SSR output and rules natively, then the real directory in the production-build browser gate at desktop/mobile, all languages and themes, including search, disclosure and existing league links.

## Dependencies

None.

Reject duplicate edition/host and canonical competition/edition identities even when event IDs differ; return no calendar rather than publishing a partial ambiguous one.
