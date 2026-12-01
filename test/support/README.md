# Read business tests through their Test APIs

The classroom subject suites use **Object Mother -> Test API -> clean Given/When/Then story**.
Start with a story; open its Test API only to inspect construction and wiring.

## Responsibilities

| Layer         | Owns                                                                              | Does not own                                                   |
| ------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Object Mother | Fresh named business examples                                                     | Shared mutable examples or expected-result algorithms          |
| Test API      | Real subject construction, in-memory port doubles, actions and plain observations | A second implementation of the rule under test                 |
| Clean test    | Given/When/Then, a business rule and literal expected outcomes                    | Production constructors, framework setup or technical adapters |

Mothers and APIs are focused by subject under `levels/`, `progress/`, `scores/`,
`leaderboard/` and `level-operations/`. Existing shared support remains compatible with its consumers.

## Example

```ts
// Given (Arrange)
const levels = new LevelOperationsTestAPI();

// When (Act)
await levels.whenLevelIsRead();

// Then (Assert)
expect(levels.failureCode()).toBe('LEVEL_NOT_FOUND');
expect(levels.operationSucceeded()).toBe(false);
expect(levels.resultSnapshot()).toEqual([]);
expect(levels.storedCount()).toBe(0);
```

The API runs the real `GetLevelUseCase`; its repository double reports an absent level.
The test asserts the business failure and absence of a successful result, not constructor calls.

## Run the retained suite

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Only the twelve adapted domain/application subject suites are retained.
The E2E runner and script were removed. Authentication, HTTP, adapter, configuration, architecture-test,
utility and real-database suites and their orphan setup helpers were removed by explicit scope decision.
Lint still enforces dependency restrictions; its former configuration regression test was removed.

## Boundaries and known limits

- Business subjects and doubles perform no database, HTTP, network or filesystem operations. Runner module loading and static fixture imports are not application I/O.
- Progress merge runs in the real Progress.mergedWith. Prepared application-port answers do not certify real Mongo CAS, indexes or confirmed writes.
- Competition ranks run in the real use cases. Prepared ordered candidates do not certify real database ordering or filtering.
- PersonalBest.consider is tested as a model operation but has no production caller. Actual MongoPersonalBestRepository.retain maximum/time/concurrency policy is now untested; prepared answers do not replace those removed tests.
- No retained test proves HTTP serialization, authentication, permissions, hashing, administrator bootstrap, Swagger, adapter parsing or runtime configuration.
- Intrinsic rules remain: positive whole level order, board geometry/connectivity, Fit/Sort rules, score/star bounds and progress/ranking decisions. Pure representation/regex/equality and field-copy-only level checks were removed.
- Dependencies and lockfile are unchanged. Removing unused test-only packages is a separate pending dependency decision.
