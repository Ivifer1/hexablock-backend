# Verify backend integration boundaries

Run `npm run test:integration` for real use cases/repositories and HTTP flows against a disposable MongoDB process. No developer database or credentials are used. The first run may download MongoDB through mongodb-memory-server; later runs can reuse its binary cache.

## Read a test

Follow Object Mother → Test API → clean Given/When/Then story. Mothers provide fresh named examples. Integration APIs wire real adapters and expose actions and plain observations; they never compute expected results or substitute the repository under test. Stories compare literal results and stored state.

- `progress/`, `scores/`, `leaderboard/`, `levels/`: persistence/use-case boundaries.
- `http/`: configured Nest HTTP boundaries and save/retrieve progress flows.
- `../support/integration/`: database lifecycle, separate persistence and HTTP APIs.

Each test file receives a unique database on a temporary MongoDB server. APIs reset scenario data and close connections. Production schemas and required unique indexes are used. Fake clocks make time deterministic; persistence and HTTP authentication are real.

## Separate checks

| Command                     | Boundary                                                             |
| --------------------------- | -------------------------------------------------------------------- |
| `npm test`                  | Retained domain/application business stories, no database or network |
| `npm run test:architecture` | Allowed/forbidden imports enforced by the real lint configuration    |
| `npm run test:integration`  | Real disposable MongoDB and configured HTTP application              |

CI runs all three commands plus lint, typecheck and build. Architecture tests check dependency direction; they are not client/backend contract tests. Pact or an equivalent consumer/provider contract suite remains out of scope.

These tests do not simulate gameplay, certify a deployed environment or real user data, or exhaustively test every possible infrastructure failure.

## Folder navigation

See the [test overview](../README.md) for the reviewed case catalogue.

- [database/](database/README.md)
- [http/](http/README.md)
- [leaderboard/](leaderboard/README.md)
- [levels/](levels/README.md)
- [progress/](progress/README.md)
- [scores/](scores/README.md)
