# Change record: fix/auth-global-window

Status: IMPLEMENTED; functional verification complete
Date: 2026-12-09

## Scope and design
Authorized follow-up: bound admitted login/register work across all usernames to 30 attempts in any
rolling 60 seconds, retaining the existing two-operation concurrency cap. The adapter reuses IClock,
AuthRateLimitError and the singleton; domain/application, credentials, dependencies and proxy trust
stay unchanged. No await occurs between checks and quota reservation. Rejections never add timestamps;
successes and failures both count. At most 30 active timestamps are kept. Retry-After uses the oldest
blocking timestamp, rounded up to positive whole seconds. This is per-instance, resets on restart,
and deliberately trades some authentication availability for bounded work; it is not distributed.

## Verification and rollback
New real HTTP/disposable Mongo cases failed with 401 rather than 429 before implementation. They cover
success/failure counting, both routes, changed usernames, exact expiry and moving-window boundaries,
unchanged health/preflight/me/progress, and no account or token on rejected registration. Existing
concurrency and legacy main scenarios remain. Main-based checks passed: 262 unit/architecture, 24 Fit seed, 20 Sort seed, 236 E2E/integration,
types, lint and build. Independent isolated rolling-window, race and concurrency probes passed;
the parent reran the probe.
Rollback removes the global window while retaining the independently verified concurrency cap.
Risk: items 2 and 4 (authentication security and synchronous admission ordering).

## Related work
Username/route windows follow separately. Classroom #83 and test-only Relic coverage stay excluded.
Native review is temporarily disabled by explicit maintainer authorization; no approval is claimed.
Codex assisted under the human-authorized scope; formal specification statuses are unchanged.
