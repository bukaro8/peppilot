# Vialy integration

Use `components/mascot/vialy.tsx` and the context mapping in `lib/mascot/vialy.ts`. The ten approved PNGs remain unchanged. Small, medium, large and hero sizes reserve intrinsic space; Next Image optimises delivery. Only the landing hero is preloaded. Belly labels use per-pose positions and are omitted where alignment is unreliable. Long names truncate; the prohibited clinic label is suppressed.

Animations are optional, finite (up to one second), transform/opacity only and gated by `prefers-reduced-motion: no-preference`. There are no animation loops or background animation timers.

Presentations include landing, dashboard, onboarding, selected calendar day, protocol/cycle/journal/measurement/injection empty states and server-confirmed success redirects. Calendar completion requires every selected-day administration to be completed and the date not to be in the future. Skipped, missed and unresolved events do not celebrate.

The first-injection acknowledgement uses the existing owner-scoped completed-log count. It appears following a successful logging redirect when the count is exactly one. Browser-local, account-keyed acknowledgement prevents refresh repeats. Blocked storage omits the decoration; clearing storage or using another browser can show it again. No clinical outcomes are inferred.

Deferred: upcoming/final-cycle-day appearances, week/consistency/finished-cycle milestones, distinct first-journal-entry milestones and cross-device acknowledgement. These need separately verified eligibility and acknowledgement semantics; no lifecycle or scheduling rules were changed for this presentation work.

Validation: 193 unit tests, 87 PostgreSQL integration tests, TypeScript, ESLint and production Docker build. Chrome checks covered landing/dashboard widths 320/360/390/430/1280, representative light/dark screens, onboarding, empty journal/protocol states, weekly/monthly calendars, real draft/cycle/injection/check-in saves and refresh suppression. Reduced-motion enablement and physical devices were not browser-tested. The hero's 640px WebP response measured 59,648 bytes versus the original 1,224,189-byte PNG; this measures delivery size, not a before/after page-speed improvement.

## Integrated planner and protocol identity

The landing hero pairs the unchanged waving artwork with a CSS planner, ahead of the mobile CTA. Its calendar is explicitly an illustration, with no medication or dose prescription. At 320px the composition reserves extra height to separate it from the CTA.

Library introductions, approved compound previews, private draft details and cycle summaries use `VialyProtocolHeading`. Labels prefer the compound portion before an en/em dash; the full record title remains unchanged. Long labels truncate with their full name in the accessible image description. Labelled confirmations use medium artwork. On a creation confirmation, the heading mascot is omitted to avoid duplication. Editors, safety notices and schedule rows remain free of mascots.

Validation for this refinement: TypeScript, ESLint, 196 unit tests, 87 isolated PostgreSQL integration tests and production Docker build passed. Chrome checks covered 320px/390px/1280px, light/dark hero and GLOW preview, a real private-copy save and cycle start, labelled draft/cycle confirmations, and long-label truncation on Retatrutide. Original images, reference definitions, authentication and scheduling logic are unchanged. Physical devices were not tested.

## Card UI

`CardVialy` / `CardVialyRow` provide an in-flow decorative slot: 72px for roomy cards, 32px for dense rows. Images are lazy, silent to screen readers, non-interactive and unanimated. Card labels use the first four characters after protocol-title shortening (for example, Retatrutide → Reta); dense-row labels remain hidden. The full compound/protocol name remains in card text. Existing larger mascot variants continue to truncate long labels.

Integrated surfaces: dashboard cycles and scheduled actions, My Cycles, cycle-date summaries, weekly/monthly occurrence rows, injection dashboard scheduled/recent cards, injection history and record summaries, Quick Log's ready-to-record card, compound library cards, approved category/preview cards and draft list cards. Existing draft detail and cycle-start summary mascots remain. Site-status tiles, adherence figures, schedule/editor rows and warnings deliberately retain their focused presentation.

Card pass validation: 200 unit tests, TypeScript, ESLint and production Docker build passed. Populated local Chrome checks covered 320/390px, tablet 768px and desktop 1280px, representative light/dark cards, completed/skipped/pending calendar rows, calendar expansion, Quick Log selection and GLOW label fit. No business logic, service, schema or reference-data changes; PostgreSQL integration tests were not rerun for this UI-only pass. Physical-device and screen-reader sessions remain unverified.

## Success confirmations

Confirmed injection records, daily check-ins, journal saves, protocol creation and cycle starts share a centered, non-interactive overlay with Vialy, a green tick and the existing success message. Each celebration randomly selects from the ten approved poses, avoids an immediate repeat, and falls back to the context pose on an image error. The one-second CSS effect floats Vialy, bursts purple/orange confetti and fades out automatically. Timing begins after the artwork loads. Reduced motion shows the static confirmation for one second. Existing redirect IDs, session storage and URL consumption prevent refresh/back navigation and duplicate notifications from replaying a success.
