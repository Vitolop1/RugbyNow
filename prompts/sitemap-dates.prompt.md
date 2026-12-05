# Verifiable sitemap modification dates

Owns `lib/sitemapDates.ts` in full. Existing sitemap routes remain unowned adapters.

## Dependencies

None.

## Purpose

Search engines must receive modification dates backed by a significant content change, rather than the time an HTTP request, export or source check happened. An omitted date is preferable to invented freshness.

## Public contract

`SitemapDateEvidence` contains optional `modifiedAt: string | null` (an explicitly identified content edit) and optional `observedAt: string | null` (an export or source check).

`sitemapDateFields(evidence: SitemapDateEvidence): {lastModified?: string}` returns a fresh object. A valid explicit UTC `modifiedAt` produces `lastModified` normalized to an ISO timestamp with three fractional digits. An absent, empty, malformed or impossible `modifiedAt` produces `{}`. `observedAt` is never a fallback, even when it is newer or valid.

## Domain decisions

1. Accept only complete UTC timestamps `YYYY-MM-DDTHH:mm:ssZ` or with one to three fractional digits before `Z`; reject timezone-free dates, offsets, surrounding whitespace and date-only values.
2. Validate the actual calendar day and time by round-tripping all supplied components. Reject rollover dates such as February 30, leap seconds and out-of-range times.
3. Preserve the supplied instant; never read the current clock or infer an update from export, observation, scheduler or request time.
4. The adapters supply this function only explicitly identified content-modification fields. `generatedAt` and player `checkedAt` are observation/export metadata and must not be substituted.
5. Static/core routes without tracked content-modification evidence omit `lastmod`; missing timestamps never trigger a current-time fallback. The integration adapters use the reviewed canonical discovery policy in `lib/searchIndex.ts`: list the canonical root rather than its /agenda alias, omit noindex basic player cards and empty entities, and retain usable routes outside discovery. This reviewed SEO policy may reduce URLs and omit advisory changeFrequency/priority; date validation itself never selects or removes a URL. Never add lastmod merely because discovery policy changed.
6. The helper has no filesystem, HTTP, environment or other external effects and does not mutate inputs.

## Verification

Native tests call both actual sitemap routes without a database, check that static/core pages omit unsupported dates, and check player observation timestamps are not emitted as modifications. A finite calendar grid calls the production helper, including leap years and invalid dates.

Both sitemap adapters include the populated /insights and /editorial canonical routes. Their snapshot generation times and other observations never produce lastmod. The legacy /weekly/week-1 template remains outside discovery.
