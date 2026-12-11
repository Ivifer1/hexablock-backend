# Change record: test/integration-boundaries

Status: PROPOSED
Date: 2026-12-02

## Authorization and scope

The user accepted the integration design (real MongoDB, HTTP endpoints, complete progress flows) and restoration of the layer-dependency regression with “dale”. Tests and their runners only; no production behavior, dependencies, lockfile, client or diagrams change. Contract tests remain deferred. This record does not set a human approval marker or authorize publication.

## Design

Integration stories follow Object Mother → Test API → clean test. Separate APIs construct real use cases/repositories or the configured Nest HTTP application. Disposable MongoDB and production schemas/indexes replace the in-memory repository doubles used by business-only stories. Existing examples are reused rather than rebuilding game physics or rule algorithms in the support layer.

The dedicated integration runner shares one temporary MongoDB process but provides a unique database per test file. Every suite resets scenario state and closes connections. The architecture regression uses isolated lint fixtures, not MongoDB. Existing business stories retain their database/network-free runner.

## Requirements and tradeoffs

Assignment §3.6 requires use-case/repository integration, HTTP endpoint checks including gameId filtering, and save/retrieve progress flows per variant. §3.4 requires inward layer dependencies. Architecture regression checks differ from the recommended client/backend Pact contracts.

The extra runner makes the slower, process-backed suite explicit. CI runs it separately so quick business tests remain quick. No package installation is needed; mongodb-memory-server and Supertest are already declared. A first MongoDB run may download its binary. No production credentials or developer database are used.

## Verification

Observed locally: 149 business cases, 21 architecture cases and 18 integration cases passed. Typecheck and build passed. Lint retains only the pre-existing unbound-method warning at mongo-progress.repository.ts:90. Independent runner verification passed: disjoint discovery, inherited environment override, isolated per-file databases and server teardown. The candidate assessment is high due to runner/CI changes; the user explicitly skipped native review for this candidate. No native reviewers ran and no review receipt or approval exists. Future reviews remain enabled. One portable runner regression preserves the environment-probe assertions without scratch paths. For test-only changes against existing behavior, controlled faults in an isolated scratch copy provide meaningful failure evidence; production is not deliberately broken in the working tree. Existing unrelated dirty files must remain byte-identical and excluded from commits.

## AI usage

Codex coordinated the authorized test design and implementation; bounded workers inspected and implemented the persistence and HTTP units. The user confirmed scope and a model substitution when the configured exploration model was unavailable. This record is separate from code and commit attribution. No automatic push, PR, merge or deployment is authorized.

## Coverage limits

The selected stories cover real retention, user/game/level separation, ranking order and filtering, level round-trip and duplicate protection, registration-backed HTTP authorization, all four variant progress save/read/list flows, malformed JSON, wrong-game levels, score-to-ranking HTTP flow and public/admin-only level boundaries. They do not certify deterministic concurrent CAS interleavings, every unconfirmed-write failure, every HTTP endpoint/alternative, or consumer/provider contract compatibility. The five isolated fault probes verify sensitivity, not exhaustive mutation coverage. A later full run exposed an unhandled expected rejection in the duplicate-level test; attaching both rejection handlers together removed the test scheduling race. The subsequent 18-case integration run completed with no unhandled errors.

## Final integration reconciliation (2026-12-09)

Maintainer authorized merging PR #83. Preserved current production and dependency lock, both seed runners, and seven authentication-admission regression tests verbatim. Added the previously verified Relic progress matrix case. Observed 149 business, 21 architecture, 26 integration/authentication and 44 seed cases passed; typecheck, lint and build passed. Updated runner-selection guidance; no diagram or live data changes. Native review disposition of this new reconciliation is recorded separately and is not implied by historical skips.
