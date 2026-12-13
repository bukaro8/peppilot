# Vialy integration

Use `components/mascot/vialy.tsx` and the context mapping in `lib/mascot/vialy.ts`. The ten approved PNGs remain unchanged. Small, medium, large and hero sizes reserve intrinsic space; Next Image optimises delivery. Only the landing hero is preloaded. Belly labels use per-pose positions and are omitted where alignment is unreliable. Long names truncate; the prohibited clinic label is suppressed.

Animations are optional, finite (600–700 ms), transform/opacity only and gated by `prefers-reduced-motion: no-preference`. There are no animation loops or background animation timers.

Presentations include landing, dashboard, onboarding, selected calendar day, protocol/cycle/journal/measurement/injection empty states and server-confirmed success redirects. Calendar completion requires every selected-day administration to be completed and the date not to be in the future. Skipped, missed and unresolved events do not celebrate.

The first-injection acknowledgement uses the existing owner-scoped completed-log count. It appears following a successful logging redirect when the count is exactly one. Browser-local, account-keyed acknowledgement prevents refresh repeats. Blocked storage omits the decoration; clearing storage or using another browser can show it again. No clinical outcomes are inferred.

Deferred: upcoming/final-cycle-day appearances, week/consistency/finished-cycle milestones, distinct first-journal-entry milestones and cross-device acknowledgement. These need separately verified eligibility and acknowledgement semantics; no lifecycle or scheduling rules were changed for this presentation work.

Validation: 193 unit tests, 87 PostgreSQL integration tests, TypeScript, ESLint and production Docker build. Chrome checks covered landing/dashboard widths 320/360/390/430/1280, representative light/dark screens, onboarding, empty journal/protocol states, weekly/monthly calendars, real draft/cycle/injection/check-in saves and refresh suppression. Reduced-motion enablement and physical devices were not browser-tested. The hero's 640px WebP response measured 59,648 bytes versus the original 1,224,189-byte PNG; this measures delivery size, not a before/after page-speed improvement.
