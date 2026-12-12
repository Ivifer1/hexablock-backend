# Test organization and reading guide

Start with the scenario; use its Testing API and Object Mother to inspect preparation.

For the grouped Given/When/Then case tables, see the [backend test catalogue](../README.md).

## Where files belong

| Directory | Purpose |
| --- | --- |
| `test/domain/` | Model and level-definition scenarios, grouped under `scores/`, `progress/` and `levels/`. |
| `test/application/` | Use-case scenarios, grouped under `progress/`, `scores/`, `leaderboard/` and `levels/`. |
| `test/technical/contracts/` | View-shape, extension and other technical contracts. |
| `test/technical/domain-values/` | Representation, coordinate, defensive-copy and other technical cases. |
| `test/support/` | Subject-specific Mothers, Testing APIs, doubles and construction helpers. |
| `test/integration/` | Real MongoDB and HTTP boundary tests. |
| `test/architecture/` | Layer-dependency checks. |
| `test/bootstrap/` | Fit/Sort seed tests, selected by their dedicated configurations. |

Keep `*.mother.ts`, `*.test-api.ts` and `*.spec.ts` names consistent. Mothers can be shared
by model and application scenarios. Do not create one helper per test or one API for the whole backend.

The layout does not claim that every scenario is already adapted. Approved business stories coexist
with reviewed application scenarios and retained technical regression coverage.
Some residual technical files cover more than one technical concern; classification can be refined
without deleting their cases. Not every test selected by `npm test` is a business rule.

## Responsibilities

| Component | Owns | Keeps out of the clean test |
| --- | --- | --- |
| Object Mother | Fresh named examples and construction of domain objects. | Domain constructors and incidental identifiers. |
| Testing API | Scenario configuration, real subject wiring, doubles, execution and assertions. | Mock setup, framework assertions and implementation details. |
| Clean test | Business context, one action and meaningful expected consequences. | `expect`, mocks and domain construction. |

Given prepares the complete context. When executes without parameters; await asynchronous actions
before Then. Then methods express results and prohibited effects in business language. Expected
business values remain explicit. For invalid-input cases, supply input data in Given and exercise
construction/validation during When, not before the action under test.

## Example

From [the personal-best suite](../domain/scores/personal-best.spec.ts):

```ts
// Given (Arrange)
const api = new PersonalBestTestAPI()
  .givenPersonalBest(120, '2026-11-25T12:00:00.000Z')
  .givenNewResult(130, '2026-11-25T12:01:00.000Z');

// When (Act)
api.whenResultIsRecorded();

// Then (Assert)
api.thenPersonalBestShouldBe(130, '2026-11-25T12:01:00.000Z');
```

Support: [ScoreMother](scores/score.mother.ts) and
[PersonalBestTestAPI](scores/personal-best.test-api.ts).
For progress reads, start at [read-progress.spec.ts](../application/progress/read-progress.spec.ts),
then inspect [PlayerProgressTestAPI](progress/player-progress.test-api.ts) and
[ProgressMother](progress/progress.mother.ts).

## Run the suites

```sh
npm test
npm run test:architecture
npm run test:integration
npm run test:seed:fit
npm run test:seed
npm run typecheck
npm run lint
npm run build
```

The default runner explicitly selects domain, application and technical suites. The separate runners
keep their own selectors; reorganizing files must not silently remove tests from execution.
See [the integration guide](../integration/README.md) for disposable-database setup.

## Boundaries of the evidence

- Unit subjects and doubles perform no database or network I/O. Module loading and static fixtures are not business I/O.
- Model merging runs in real `Progress.mergedWith`; record comparison runs in real `PersonalBest.consider`.
- Application-port answers do not prove MongoDB retention, indexes, concurrency, ordering or filtering.
- Ranking tests assign positions to prepared ordered candidates; they do not prove database ordering.
- Unit scenarios do not prove JWT, HTTP serialization, permissions or deployment. Integration covers only its named scenarios.
- Integration also selects the retained authentication-admission regressions with disposable MongoDB and a controlled hasher.
- Production, dependencies and lockfile are unchanged by this organization.

## Folder navigation

See the [test overview](../README.md) for the reviewed case catalogue.

- [auth-limits/](auth-limits/README.md)
- [fit-seed/](fit-seed/README.md)
- [integration/](integration/README.md)
- [leaderboard/](leaderboard/README.md)
- [levels/](levels/README.md)
- [progress/](progress/README.md)
- [scores/](scores/README.md)
- [seed/](seed/README.md)
