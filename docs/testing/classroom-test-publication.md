# Classroom test publication chain

This integration branch assembles the review chain for the approved classroom business-test rewrite, scope cleanup, layer-dependency regression and real MongoDB/HTTP integration stories. Nothing in this chain changes production behavior, dependencies, lockfile or diagrams.

## Review units

| Position | Unit | Source boundary |
| --- | --- | --- |
| 1 | Level-domain Mothers, Test APIs and clean stories | aea9373 |
| 2 | Progress business stories | 3a5d0b5 |
| 3 | Score and submission business stories | 3b874b8 |
| 4 | Leaderboard and ranking stories | 9b255f8 |
| 5 | Level-operation stories | aed5f52 |
| 6 | Business-only scope cleanup and documentation | 91a52d5, 74cb70d |
| 7 | Layer-dependency architecture regression | 32a3bb4 |
| 8 | Real persistence/HTTP integration and isolation regressions | b9e94d9, 326c630, d7274ab |

Every review PR targets its immediate parent; the first targets this tracker branch. The tracker was originally published as draft/no-merge. The maintainer subsequently authorized final integration on 2026-12-09; the reconciled head requires green CI before merging. PR #80 is a different, earlier test proposal and is not modified or merged by this chain.

## Preserved boundaries

The publication starts from current main and retains its shared testing harness. Previously verified test bytes are reused, not rewritten to meet a line budget. Cohesive oversized units use a maintainer-authorized size exception; deletions, Mothers, Test APIs and their stories are not artificially separated merely to lower counts.

The final assembled test state has 149 business cases without database/network access, 21 dependency-boundary cases, and 26 real MongoDB/HTTP integration cases (19 selected integration stories, including Relic, plus seven retained authentication-admission regressions). Dedicated Fit and Sort seed suites add 44 cases. CI results belong to the exact PR head, not to a prior local run. See each PR's checks before integration.

Native reviews explicitly omitted for the earlier test candidates remain omitted; there is no native approval or receipt. This publication does not convert functional verification into an adversarial-review approval. Consumer/provider contract tests and exhaustive concurrency/CAS failure matrices remain out of scope.

## Final reconciliation (2026-12-09)

The maintainer authorized final integration of PR #83. Current production sources, Mongoose security patch, authentication admission controls and both seed runners remain unchanged. The integration runner explicitly selects the seven authentication-limit cases added after this chain was prepared; their original assertions and helper remain intact. The former broad E2E suite remains intentionally removed, so this is selected regression coverage rather than exhaustive authentication/OpenAPI coverage.
