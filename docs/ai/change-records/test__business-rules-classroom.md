# Change record: classroom business-rule tests

Status: IMPLEMENTED LOCALLY — test-only adaptation; no production-design approval or publication implied.
Author: Ivifer1
Date: 2026-11-30

This record describes the initial migration before the later explicit suite removal.
Current scope: [business-only cleanup](test__business-only-scope.md).

## Scope and reason

Adapt the level, progress, score and ranking subject tests to the classroom structure:
Object Mother -> Test API -> clean Given/When/Then story. Prioritize domain and application rules.
Keep integration/E2E and the separate technical suites unchanged for now. No numeric reduction target applies.

No production behavior, data representation, DTO boundary, framework wiring, runner, dependency or CI setting changes.
The pre-existing terminology edits remain separate local work. Draft PR80 and historical worktrees are untouched.

## Participants and responsibilities

| Subject          | Test support                     | Real behavior exercised                                                                    |
| ---------------- | -------------------------------- | ------------------------------------------------------------------------------------------ |
| Levels           | `test/support/levels/`           | Common validation, topology/connectivity, Fit/Sort rules and existing value invariants     |
| Progress         | `test/support/progress/`         | Merge maxima, retained completion, model/game constraints and progress use cases           |
| Scores           | `test/support/scores/`           | Score model operations and submit-score scope/permitted-level decisions                    |
| Ranking          | `test/support/leaderboard/`      | Competition positions, exact ties and game/level scope selection                           |
| Level operations | `test/support/level-operations/` | Read/create/replace/delete use-case results, missing levels and rejected unsupported games |

Mothers return fresh named examples. APIs centralize real construction and port doubles.
Clean tests import their test support instead of constructing production classes. Expected results remain literal.
No support double implements the merge, ranking or score-retention policy being claimed as tested.

## Scenario preservation and additions

- Retain valid existing rule scenarios; replace reference identity, freeze and incidental strategy-call checks with
  observable values, protected state and actual strategy acceptance/rejection.
- Add missing unit stories for progress use cases, score-scope selection, ranking-scope selection and level
  read/write operations. Rejections assert their business error and absence of an inappropriate handoff/result.
- Keep the shared level fixture and existing shared fakes compatible with their unchanged consumers.
- Do not remove tests simply to reduce a count. Separate technical checks remain optional evaluation material,
  not a substitute for the domain/application stories.

## Verification

- Existing focused baselines were observed before migration.
- After formatting only owned files: levels 120, progress 27, scores 16, ranking 12 and level operations 11
  stories passed in their focused selections. These counts describe executions, not quality thresholds.
- Parent spot check: score model + submit-score selection, 16/16 passed.
- Joint `npm test`: 27 files / 310 cases passed. This includes the unchanged technical suites.
- `npm run typecheck`: passed.
- `npm run lint`: passed with three pre-existing `unbound-method` warnings in
  `mongo-progress.repository.ts:90` and `bootstrap-first-admin.e2e-spec.ts:163,273`.
- Formatter check: the 30 new/changed TypeScript test/support files passed.
- Isolated baseline: 12 classroom files / 186 scenarios passed.
- Seven isolated faults were detected by their targeted business expectations: wrong progress maximum, missing
  board connectivity, missing Fit area check, wrong-game score submission, ranking tie timestamp ignored,
  wrong-game progress sync and missing-level replacement incorrectly accepted. Every faulty run exited 1.
- Three equivalent implementations passed: reversed maximum comparison (13 scenarios), equal copied score record
  instead of reference identity (8), and defensive coordinates without Object.freeze (120).
- Each scratch source was restored between probes; final scratch source bytes matched the candidate.
- Parent removed the single isolated scratch after collecting these results; no probe modified live production.
- Integration/E2E were not executed, intentionally. Runtime build/database checks are not claimed.

This is a test-architecture migration over unchanged healthy production. No manufactured implementation RED
is claimed; fault probes are separate evidence of regression detection.

## Limits

`PersonalBest.consider` has no production caller; its model stories do not certify the endpoint's active retention policy.
That policy and database concurrency remain covered by existing, deferred integration/E2E suites.
The DTO/dataType architecture question remains unresolved and is not implemented by this work.

Risk: none — only test/support and explanatory documentation changes; existing production and shared helpers unchanged.

## AI usage

Codex assisted with read-only mapping, subject-focused test-support migrations and local verification.
The user requested the classroom testing architecture and prioritized business/application rules over technical checks.
Independent writers used disjoint subject surfaces; the parent retained git ownership and performed a seam check.
See `test/support/README.md` for the executable selection and architecture walkthrough.

## Local work units

- aea9373: classroom level-rule Test APIs.
- 3a5d0b5: progress domain/application stories.
- 3b874b8: score model and submission-scope stories.
- 9b255f8: ranking positions and scope stories.
- aed5f52: level read/write use-case stories.

Each implementation boundary was assessed as medium, under_budget; no native review was due.
The open assessed range remains based on 06bd7dd. No push, PR, merge or deployment was performed.
The private feature log is kept locally rather than included in this public-facing change record.
