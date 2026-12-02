# Minimal rugby loading oval

Owns app/components/RugbyBall.tsx in full. Decorative artwork, no sports data or side effects.

## Dependencies

None.

## Public contract

RugbyBallArt({shadow=true}) returns an aria-hidden inline SVG with viewBox 0 0 180 160, one rugby oval and two restrained curved panel lines. Preserve the named export for existing sponsor artwork; an optional soft shadow is omitted when shadow=false. Use white/green contrast and a rounded elongated rugby silhouette, not an American football seam or external bitmap.

Default RugbyBall({spinning=false,small=false}) wraps the art in an aria-hidden span with existing rn-rugby-loader class and optional rn-rugby-spinning/rn-rugby-small. Loading text outside the decorative image conveys status. No IDs, external requests, random values or global state.

Global CSS in app/globals.css retains these class names: only rn-rugby-spinning animates a small vertical sway and rotation over2.8s; quiet when empty/static. Reduced-motion disables both body and shadow animations. Keep the same size hooks so existing callers remain compatible.

## Verification

Native SSR tests verify decorative semantics, no motion class by default and named export/shadow behavior. Browser checks verify reduced-motion computed style and appearance in light/dark and mobile/desktop. The home fixture Story covers visible loading/empty states; no new standalone user loop.
