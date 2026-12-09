# Change record: fix/auth-concurrency-limit

Status: IMPLEMENTED; main-based functional verification complete
Date: 2026-12-09

## Scope and design
The maintainer authorized suitable authentication limits and production publication after green CI.
First independently useful unit: at most two authentication operations in flight per instance.
AuthAttemptLimiter wraps actual promises with try/finally, shared by login/register via AuthModule.
AuthRateLimitError carries a safe Retry-After value through HttpErrorFilter; CORS exposes the header.
Controllers validate credentials, delegate one use case and map its result as before. No domain or
application change, new library, IP trust, account policy or public credential normalization.
SRP keeps technical admission out of business cases. The wrapper reuses the existing boundary.
Other variants and authenticated game routes do not change. Instance-local; no distributed guarantee.

## Verification and rollback
A new real-HTTP/disposable-Mongo regression, using the existing FakePasswordHasher with controlled
promises, failed with 401 instead of 429 before the fix. It covers pending work after time advances,
synchronous outcome failures, slot release, generic error shape and shared routes. Main's existing
login/registration validation and success tests are retained, not duplicated or removed.
Main-based checks passed: 262 unit/architecture, 24 Fit seed, 20 Sort seed, 234 E2E/integration,
types, lint and build. Independent isolated concurrency/filter/controller probes found no blockers.
The OpenAPI regression now requires the added 429 and Retry-After schema. Rollback removes this admission wrapper,
its singleton wiring, typed retry header and associated docs/tests without changing credentials.
Risk: items 2, 3, 4 (security, shared error boundary, async admission). Diagram B4 includes these types.
Native review is temporarily disabled by explicit maintainer authorization; no approval is claimed.

## Related work
Classroom #83 and test-only Relic coverage remain excluded. Global/user rolling windows follow
as separate production units, with their own tests/docs. Codex assisted under the approved scope.
