# Change record: business-only testing scope

Status: IMPLEMENTED AND VERIFIED LOCALLY — no publication or production-design approval implied.
Author: Ivifer1
Date: 2026-11-30
Baseline: 91a52d5 on test/business-rules-classroom.

## Authorized scope

The maintainer explicitly confirmed removing E2E/integration now and keeping only the already-adapted business/domain/application tests.
This supersedes earlier deferral, not historical execution facts.

## Removed and retained

- Remove 34 non-selected suites: 15 technical/account/utility/architecture unit suites, 14 E2E suites and 5 Mongo integration suites.
- Remove four orphan shared/auth/Mongo setup helpers and the E2E configuration.
- Preserve twelve adapted subject suites, their focused Mothers/Test APIs and shared level fixture.
- Remove level representation/equality/regex/name-format stories and the field-copy-only story. Keep positive whole level order, geometry, connectivity, Fit/Sort, progress, score and ranking rules.
- Narrow the level value API to ordering and remove unused comparison fixtures/observations.
- Remove only the obsolete E2E package script and CI invocation; retain commitlint, lint, types, unit and build gates.
- Keep the unit runner, production TypeScript, dependencies, lockfile, harness, DTO boundaries, diagrams and other repositories unchanged.

## Coverage limits

Removed coverage includes HTTP, JWT/roles/hash/bootstrap, adapters, OpenAPI, startup/configuration and real database behavior.
The retained suite does not certify actual score retention/time/concurrency, progress CAS/index/acknowledgement, or Mongo uniqueness/non-upsert/filtering/ordering.
Model-only PersonalBest.consider stories do not replace removed active Mongo retention tests.
Original NFR-004 remains with an explicit narrower current-scope note. Earlier execution records remain historical.

## Verification

- First post-cleanup unit run: 12 files / 149 cases passed.
- Typecheck, lint and build passed. Lint retains one pre-existing unbound-method warning at mongo-progress.repository.ts:90.
- Formatter CHECK of the four changed TypeScript files, package manifest and CI YAML passed; diff-check passed.
- Independent verification found S1-S3 met with no corroborated blockers: exactly twelve clean suites, preserved domain/application rules, and no broken current-document links.
- Independent script/CI probes confirmed the only operational removals are test:e2e and its invocation; unit configuration, dependencies and lockfile are unchanged.
- The removed command fails explicitly with Missing script: test:e2e (exit 1), rather than silently passing an empty suite. All remaining CI gates are retained.
- Parent spot check repeats that removed-command failure as an intentional contract change.
- Initial migration fault/equivalence results are historical evidence at 91a52d5; they were not rerun after this narrower selection.
- No database/network tests or production behavior changes are intended.

## Risk and review

Risk: item 5 — removal of an obsolete test command and its CI invocation.
Remaining gates are not bypassed or disabled; no passWithNoTests, skip or artificial exclusion is introduced.
Independent configuration verification and native candidate review/consent are separate checks.

## AI usage

Codex mapped consumers, performed the explicitly requested deletions and updated current documentation.
Rules, not a numerical reduction target, determined the retained cases.
