# Consultar plataformas y guías oficiales por país

As a rugby supporter looking for a legitimate place to watch, I want official platform and organizer links grouped by country, so that I can check their own schedules without mistaking a directory for a confirmed broadcast.

## Acceptance criteria

1. On `/watch`, choosing France shows "CANAL+" with an official source link and its source-review date above the existing external alternatives.
2. Choosing Argentina, United Kingdom, United States or Italy shows that country's regional entry plus international sources; "Other countries" shows only international sources.
3. The directory clearly says it does not confirm a particular match or availability in the selected country, in ES/EN/FR/IT.
4. Changing countries does not create a confirmed match broadcast, and the existing external alternatives remain separately labelled "Unverified".

## What must not change

- No account, purchase, geolocation or new click tracking is required to consult the directory.
- Existing television confirmations still require match-specific source evidence.
