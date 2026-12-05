# Find the rugby day immediately

As a rugby follower browsing another date, I want a simple calendar and a reliable Today control, so that I can return to the matches I need without resetting my choices.

## Acceptance criteria

1. Rugby Hoy and Agenda show a calendar icon next to the day arrows. I can open it, change month and year, select a date and see that date's agenda immediately.
2. Today returns to the actual current day in my selected timezone even if the previous clock refresh happened before midnight, then continues following the day automatically.
3. The selected date says Ayer, Hoy or Mañana when applicable and always exposes its full exact date. Other dates show their weekday and date, including across months, years and leap days.
4. The calendar distinguishes the current day and selected day. Recorded-match markers describe only available records; an unmarked day does not claim confirmed absence of matches.
5. Date navigation preserves my filters, saved matches and collapsed competitions. A selected explicit date remains stable across midnight and timezone changes, and returning to Today removes stale match links.
6. The calendar is usable by keyboard, closes with Escape and after selection, and fits phone, tablet and desktop in all four languages and three themes.

## What must not change

- Scores, match states, kickoff times, sources and viewing links remain factual.
- The complete agenda and automatic upcoming matches remain available.
