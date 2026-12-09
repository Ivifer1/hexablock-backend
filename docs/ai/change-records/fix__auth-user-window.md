# Change record: fix/auth-user-window

Status: IMPLEMENTED; functional verification complete
Date: 2026-12-09

## Scope and design
Final authorized admission unit: at most five admitted attempts per validated username and route
in any rolling 60 seconds, retaining the 30-attempt global window and two-operation concurrency cap.
AuthAttemptLimiter reuses IClock and the typed HTTP retry error. Controllers pass the username only
after existing validation; no new normalization, IP trust, account lockout, dependency or domain rule.
Login and register have separate username buckets; the global limit remains shared. All reservation
checks are synchronous before awaiting work. Rejected attempts never create buckets or extend quota.
Only active admitted timestamps are retained: the existing global window bounds buckets to at most30.
When multiple limits block, Retry-After reflects the latest blocking expiry, rounded up to seconds.
Per-instance counters reset on restart; the documented global availability tradeoff remains.

## Verification and rollback
Four added real-HTTP/disposable-Mongo scenarios failed before implementation, while the three earlier
admission scenarios passed. New cases cover the sixth login/register attempt, exact recovery, sliding
expiry, independent usernames and routes, standard 429 body and browser-visible Retry-After.
Legacy main validation/login success cases remain intact and avoid redundant replacement suites.
Main-based checks passed: 262 unit/architecture, 24 Fit seed, 20 Sort seed, 240 E2E/integration,
types, lint and build. Independent isolated key/window/race/memory-bound probes found no blockers;
the parent reran the probe. Rollback removes only username buckets and
their controller key arguments, retaining global/concurrency protection. Risk: items2/4 (auth/ordering).

## Related work
No classroom #83, test-only Relic, runner, CI or dependency changes. Shared diagram B4 already includes
the complete authorized limiter. Native review is temporarily disabled by explicit maintainer choice;
no approval is claimed. Codex assisted under the authorized scope; formal spec statuses are unchanged.
