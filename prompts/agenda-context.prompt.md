# Rugby agenda competition context

Owns lib/agendaCompetition.ts, app/components/AgendaCompetitionHeader.tsx and app/components/CompetitionSidebar.tsx in full, plus scripts/pdd-agenda-context.mjs. Brownfield DailyAgendaClient wiring and its CSS remain surgical unowned adapters. No source data or importer changes.

## Dependencies

None. Browser host and caller supply real fixture data; the offline adapter loads the owned competition module.

## User outcome

Every recorded match should be easy to identify by teams, competition and known edition. Enlarge authentic team crests in agenda rows to38px, with a contained32px frame on mobile, retaining exact asset fallback and dark-mark contrast. Desktop uses balanced names/crest/score columns; mobile stacks home then away with aligned crests and score. Existing TV evidence, source states, favourites, manual date controls, automatic upcoming dates and all rows remain reachable.

## Context and order rules

classifyCompetition({slug,name,country_code?,region?}) returns a navigation group and localized type/context based only on the known exact existing slugs, svns- prefix already used for Sevens, or explicit country metadata. Known national XV competitions are selections, Champions/Challenge are international cups, SRA is Americas (not Argentina), European club leagues are Europe, Argentine club competitions Argentina, Pacific rugby Oceania. Unknown entries remain Other competitions: do not invent gender, age, discipline or structure from team names. Empty categories are omitted. Four language dictionaries ES/EN/FR/IT include clear category/type labels. No fixtures or champions inferred.

competitionGroupKey(entry) identifies by exact competition slug when supplied, otherwise exact source name in a separate namespace, plus edition and explicit or catalogue-derived discipline. competitionRuns(entries, preferredSlugs = []) groups a single civil day by that identity even if internally interleaved. Sort each bucket by parsed kickoff UTC, unknown kickoffs last, retaining input order when tied. Order buckets by their first sorted kickoff, breaking ties by first appearance. In the selected day only, explicitly ordered league preferences can place whole buckets first by slug; chronological order remains inside every bucket, and other buckets keep their relative order. Never lose, copy across buckets or mutate a row; callers supply a full day already selected in the display timezone. Header displays the competition, edition, known category or neutral label, count, crest and existing hub link. No fabricated round.

matchesCompetition(entry,selected) is the actual agenda filter predicate: empty selection accepts every entry; otherwise require exact competitionSlug. The offline adapter surface=selection exercises this actual predicate to return selected IDs and reset IDs, and the actual production toggleSlug helper to return following and unfollowed league lists. Browser AC4 must assert exact visible row identities after selection, full restoration with All matches, and follow/access/unfollow from the mobile explorer.

## Navigation screen

CompetitionSidebar retains catalog abort/fallback, hidden competitions, followed league order, follow/unfollow and existing exact Los Pumas XV link. Sidebar uses semantic nav and localized category headings/counts. All/Hoy resets selected competition via existing callback instead of reloading when available. Selected competition is aria-pressed on filter buttons or aria-current on links, and its category stays open on refresh/route changes. Followed teams have direct exact slug links, with the existing team asset/name fallback; no unverified team alias. Featured picks retain existing deterministic fallback. Details category groups remain keyboard-operable and collapsible. At<=800px a native details explorer exposes the same navigation in document flow, closed initially to keep the agenda first. It replaces the formerly hidden sidebar without overlay, focus trap or horizontal scroller. At desktop nav is expanded, sticky and bounded. Search/filters remain complementary. Keep pages outside agenda usable as link navigation.

## Verification adapter

Offline scripts/pdd-agenda-context.mjs reads JSON stdin and returns JSON; surface=classify uses classifyCompetition; surface=runs returns arrays of IDs from competitionRuns; surface=crest returns production AGENDA_CREST_SIZE. Optional argv JSON pointers select results. No network or AI. Native/property tests bind directly to these modules; real browser verifies layout, crest sizes, full header context, filters/navigation, four languages/light/dark/rugby themes, no overflow at320/390/1440, no console errors, today/upcoming separation and load-more. Capture real public before and local after with identical date/theme/viewport and advertisements blocked. Deliberate mutation must cause an assertion failure and be restored.

## Appearance

![Agenda context layout](views/agenda-context.ui.svg)

Illustrative relational screen: navigation, day-heading, competition-heading, match-rows and next-day. Green identity, compact editorial borders, stronger date/competition contrast and breathing room without giant cards. Shared variable colours support all themes. Navigation controls44px where practical, visible focus and no animation required. Scoped CSS avoids unrelated news changes. No new dependency or external images.

At320px large French text, the agenda title/update status wraps in its existing header so the refresh control remains within the viewport.

## Disclosure integration
AgendaCompetitionHeader accepts optional linked=false to render static text inside a native CompetitionGroup summary; default linked=true retains existing direct hub links. The full count, edition and exact identity are always visible. The separate group owns persistence; this header never changes stored preferences. Logo has no forced white background.

Outside the agenda callback surface, All matches links to /agenda, the full calendar. The / home callback keeps its existing in-place reset semantics.
