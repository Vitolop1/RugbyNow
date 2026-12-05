# Recognize a live match

As a rugby supporter following matches, I want live encounters to stand out consistently, so I can find ongoing play without mistaking a delayed or completed match for live action.

## Acceptance criteria

1. On the agenda, competition and team match rows, an observed live match has a red outline and a localized live badge, readable scores and a discreet indicator.
2. The badge preserves available verified minute, half-time, extra-time and shootout information. It never invents minutes from kickoff.
3. Completed, suspended, postponed, abandoned and unknown states do not show the live badge, even when the kickoff has passed.
4. The badge works in Spanish, English, French and Italian in all three themes; reduced motion removes the pulse.
5. Automatic updates continue using existing freshness protections and remove the live appearance when a newer completed observation arrives.
