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

## Run the classroom subject suites

```sh
npm test -- test/domain/level test/domain/progress test/domain/score test/application/player-progress.use-cases.spec.ts test/application/submit-score.use-case.spec.ts test/application/get-leaderboard.use-case.spec.ts test/application/query-leaderboard.use-case.spec.ts test/application/public-levels.use-cases.spec.ts test/application/manage-levels.use-cases.spec.ts
```

`npm test` also runs existing technical, account/authentication, utility and architecture suites.
Those suites remain additional protection; their presence is not a claim that they are the classroom business-test selection.
No runner, dependency or CI configuration changed.

## Boundaries and known limits

- Business subjects and doubles perform no database, HTTP, network or filesystem operations. Runner module loading
  and static fixture imports are not application I/O.
- Progress maximum/merge rules run in the real `Progress.mergedWith`. Application port doubles return prepared
  results; they do not implement merging.
- Ranking doubles return prepared ordered candidates. Competition ranks are assigned by the real use cases;
  actual database ordering/filtering remains an integration concern.
- `PersonalBest.consider` is tested as a model operation but has no production caller. Active score retention,
  equal/lower-attempt timestamps and concurrency are implemented by `MongoPersonalBestRepository.retain`.
  Prepared record-port answers do not prove those persistence rules.
- Integration/E2E suites are unchanged and deferred for a separate phase. No MongoDB or real-account checks are
  implied by the unit results.
- Input/dataType invariants already covered by the migrated subjects remain protected, without presenting
  syntax-only checks as the central business stories.
