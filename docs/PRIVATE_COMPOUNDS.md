# Private compounds

Create an owner-only compound from **Create custom protocol → Add a private custom compound**. Choose standalone or blend, then use the existing protocol editor for stage doses, frequency, route and duration. For a blend, paste one ingredient per line, optionally including its quantity, such as `- NAC: 7.5 mg`. The editor separates ingredient names, quantities and units and totals complete compositions using exact decimal arithmetic. Names-only lists remain supported. Advanced settings allow ingredient names, units and masses to be edited. Choose **As needed** for an unscheduled protocol. Existing private compounds with quantities embedded in their ingredient names are interpreted when reopened without changing stored records. Private compounds never appear in the public catalogue or approved library.

Migration `0018_mature_risque.sql` adds a nullable catalogue owner reference; existing reference entries stay shared and unchanged. Private protocol, cycle and public-template validation enforce compound ownership. Existing cycle snapshots and recorded actual doses are unchanged by draft edits.

Blank injection volume uses standard (≤0.8 mL) timing: red on the injection date, amber the following day, then green. Only an explicitly recorded volume above 0.8 mL uses two red days, one amber day, then green. Rotation uses recorded local dates across all completed injections, including historical corrections. Future records do not affect an earlier date's recency.

Account fixture cleanup must delete owned cycles and drafts before deleting an account that owns private compounds, because cycle snapshots retain compound references.

Authenticated browser QA for this change is pending: the browser connection was unavailable. Do not treat earlier UI screenshots as evidence for these changes.
