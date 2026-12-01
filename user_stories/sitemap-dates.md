# Search engines receive honest page modification dates

As the publisher of RugbyNOW, I want sitemap dates to describe actual content changes, so that repeated visits or data checks do not claim that every page was edited.

## Acceptance criteria

1. The core sitemap omits modification dates for pages whose last significant content change is unknown.
2. The main sitemap omits modification dates for static pages and does not present player source-check times as page edits.
3. A known valid UTC content-update timestamp is preserved; missing or impossible timestamps result in an omitted date.
4. Reading either sitemap again preserves its URLs and does not manufacture a new modification time.

## Rules to check

- Export and source-observation times are not evidence of a page edit.
- An invalid date is omitted rather than rolled into another month.
