# HexaBlock Suite — Backend

[![CI](https://github.com/Ivifer1/hexablock-backend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ivifer1/hexablock-backend/actions/workflows/ci.yml)
[![Tests: business and application rules](https://img.shields.io/badge/tests-business%20%26%20application%20rules-blue)](#tests)
[![License: team approval pending](https://img.shields.io/badge/license-team%20approval%20pending-lightgrey)](#license)

REST API for HexaBlock Suite: JWT authentication, progress sync per user and `gameId`, leaderboards and level management.

Implemented routes and their request/response contracts are documented in the [API contract](docs/specs/api-contract.md).
The [spec dashboard](docs/specs/dashboard.md) distinguishes implementation, verification and specification approval.
See the [extensibility guide](docs/EXTENSIBILITY.md) for implemented extension points and their limits.
Integration into `main` does not imply deployment or production database provisioning.

## Architecture

Clean Architecture with four layers. Source code dependencies only point inwards:

```
src/infrastructure  →  src/adapters  →  src/application  →  src/domain
```

| Folder | Layer | Contains |
|---|---|---|
| `src/domain` | Entities | Users, progress per `gameId`, scores, generic level schema |
| `src/application` | Use Cases | Use cases and the ports they depend on |
| `src/adapters` | Interface Adapters | HTTP controllers, DTOs, mappers, port implementations |
| `src/infrastructure` | Frameworks | NestJS bootstrap, modules (composition root), database, configuration |

The dependency rule is enforced by oxlint (`no-restricted-imports` overrides in `.oxlintrc.json`): an inner layer that imports an outer layer, or `domain` / `application` importing NestJS, Express, Mongoose or the MongoDB driver, fails `npm run lint` and CI. A dedicated architecture suite checks the configured import restrictions with allowed and forbidden examples.

Persistence: MongoDB with Mongoose, only in `adapters` and `infrastructure` (see [ADR-0001](docs/adr/0001-mongodb-with-mongoose.md)).

Inner layers also avoid structural coupling in their names: ports and methods state intent (`IProgressRepository.save`), never the mechanism (`insertRow`, `signJwt`). Each layer folder has a README with its rules.

## Backend scope and level extensibility

This repository validates and stores level definitions; it does not run the mobile game engine or implement the client's level Builder.
The [level format](docs/specs/level-format.md) combines common metadata and board cells with a variant-owned section.
Section validators and topology implementations are registered in the composition root rather than selected by variant conditionals in the common workflow.

## Design Patterns

| Pattern | Implemented participants | Why it is used |
| --- | --- | --- |
| Strategy (GoF) | [ILevelSectionValidator](src/domain/level/level-section-validator.ts), [Fit](src/domain/level/fit/hexa-fit-section-validator.ts), [Sort](src/domain/level/sort/hexa-sort-section-validator.ts), [LevelValidator](src/domain/level/level-validator.ts) | Vary section rules behind one validation contract; infrastructure supplies registrations |
| Adapter (GoF) | [JwtTokenIssuer](src/adapters/security/jwt-token-issuer.ts) implements [ITokenIssuer](src/application/ports/token-issuer.ts) around Nest's JwtService | Keep JWT library calls outside application |
| Registry and Strategy | [GameCatalog](src/application/game-catalog.ts), [progress models](src/application/progress/progress-model.ts) | Select independent progress/ranking capabilities from one variant definition |
| Repository and ports/adapters | [IUserRepository](src/application/ports/user-repository.ts), [MongoUserRepository](src/adapters/persistence/mongo/mongo-user.repository.ts) | State business persistence intent inward, implement storage details outward |
| dataType and Data Mapper | [Score](src/domain/score/score.ts), [PersonalBestMapper](src/adapters/persistence/mongo/personal-best.mapper.ts) | Preserve validated business values across stored representations |

Registry, Repository and Data Mapper are architectural patterns, not additional GoF claims.
Validated domain values are represented by dataTypes.
[Construction functions](src/infrastructure/levels/create-level-validator.ts) assemble strategies; they are not proof of GoF Factory Method or the client's per-variant Abstract Factory.

## SOLID

The following are small excerpts of existing code, not new implementation or standalone examples to execute.

| Principle | Concrete evidence | Code excerpt |
| --- | --- | --- |
| Single responsibility | [AuthController](src/adapters/http/auth/auth.controller.ts) maps HTTP; [RegisterUseCase](src/application/use-cases/register.use-case.ts) coordinates ports | `this.registerUser.execute(parseCredentials(body))` |
| Open/closed | [LevelValidator](src/domain/level/level-validator.ts) delegates to registered strategies; the [extension test](test/domain/level/level-section-registry.spec.ts) adds a fake extra game | `validator.registerSection(GameId.of('extra-game'), extra)` |
| Liskov substitution | [Fit](src/domain/level/fit/hexa-fit-section-validator.ts) and [Sort](src/domain/level/sort/hexa-sort-section-validator.ts) satisfy the shared [section contract](src/domain/level/level-section-validator.ts) for their matching sections; the common caller needs no concrete cast | `section.validate(level, topology)` |
| Interface segregation | [Catalog interfaces](src/application/game-catalog.ts) split progress from ranking; [GetLeaderboardUseCase](src/application/use-cases/get-leaderboard.use-case.ts) needs only the [read port](src/application/ports/leaderboard-query.ts), not score-write operations | `constructor(private readonly query: ILeaderboardQuery)` |
| Dependency inversion | [RegisterUseCase](src/application/use-cases/register.use-case.ts) receives repository/hasher/clock/token ports; [AuthModule](src/infrastructure/auth/auth.module.ts) supplies concrete dependencies | `new RegisterUseCase(users, hasher, clock, tokens)` |

Substitution here does not mean Fit validators accept Sort data. Each strategy must honor the common interface for its registered section; [Fit](test/domain/level/hexa-fit-section.spec.ts) and [Sort](test/domain/level/hexa-sort-section.spec.ts) tests exercise those section-specific rules through the common validator.
Open/closed extension permits composition/configuration changes; it does not promise that every future rule or payload shape is a registration-only change.

## AOP

JWT/role guards and the HTTP error filter centralize HTTP-level authentication, authorization and error translation.
No additional custom AOP decorators are planned for this backend. The project-level AOP requirement is assigned to the client implementation and must be demonstrated and documented there; this README does not claim that client work is complete.

## Getting Started

Prerequisites: Node.js 24, npm and an explicitly selected development MongoDB database.

```bash
npm ci
cp .env.example .env
```

Before starting the server, edit `.env`: set `MONGODB_URI` to the intended development database and replace `JWT_SECRET` with your own secret of at least 32 UTF-8 bytes. Never commit `.env`, passwords, connection credentials or tokens.

```bash
npm run start:dev
curl http://localhost:3000/health
# {"status":"ok"}
```

The HTTP port defaults to 3000. A local HTTP address does not guarantee an isolated database: the server uses the configured `MONGODB_URI`, which may point elsewhere.

### Optional authentication walkthrough

Use a disposable development database. Registration creates an actual player in that database; it is not a mock or a pre-seeded account.
There is no documented default player password. Do not use personal credentials or a password reused elsewhere.

1. Enable local Swagger as described below.
2. Send `POST /api/v1/auth/register` using a fictitious development username and a unique development-only password.
3. To sign in again, send the same values to `POST /api/v1/auth/login`.
4. Copy the returned `accessToken` into Swagger's **Authorize** dialog and try `GET /api/v1/auth/me`. Treat that token as a secret.

Both requests accept this shape. The angle-bracket values are placeholders to replace, not a working account or a payload to submit unchanged:

```json
{
  "username": "<fictitious-development-username>",
  "password": "<unique-development-only-password>"
}
```

Choose a username satisfying the constraints in the [API contract](docs/specs/api-contract.md).
Do not put actual credentials in shared examples, screenshots or copied terminal commands.

| Variable | Required | Meaning |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret that signs the access tokens, at least 32 bytes; the app does not start without it |
| `JWT_EXPIRES_IN` | no | Token lifetime in seconds (default `604800`, 7 days; at most `2592000`, 30 days) |
| `PORT` | no | HTTP port (default `3000`) |
| `SWAGGER_ENABLED` | no | Set to `true` to serve API documentation (disabled by default) |

Business routes live under `/api/v1`; the health check is `GET /health`. See the [full API contract](docs/specs/api-contract.md).

### Hosted API

The shared backend is available at `https://hexablock-backend.onrender.com`.
Use [`GET /health`](https://hexablock-backend.onrender.com/health) for its public health check;
business endpoints use `https://hexablock-backend.onrender.com/api/v1` and the authentication
rules below. This is the REST API, not a hosted mobile-client page. Database credentials and
JWT signing secrets remain deployment environment settings, never repository content.

### Implemented routes

Paths below are relative to `/api/v1`, except `/health`.

| Access | Routes |
| --- | --- |
| Public | `GET /health`, `POST /auth/register`, `POST /auth/login` |
| Public level reads | `GET /levels?gameId=…`, `GET /levels/:id` |
| JWT | `GET /auth/me`, `GET /progress`, `GET /progress/:gameId`, `PUT /progress/:gameId`, `POST /scores`, `GET /leaderboard/:gameId` |
| JWT and current administrator role | `POST /levels`, `PUT /levels/:id`, `DELETE /levels/:id` |

Administrative level writes check the role currently stored for the user, not a potentially stale role claim in the token.
Public registration never grants administrator privileges.


### Authentication admission

Login and registration share one in-memory limiter per application instance:
- At most **5 admitted attempts per validated username and route** in any rolling 60 seconds.
- At most **30 admitted attempts globally** across both routes in any rolling 60 seconds.
- At most **2 authentication operations in flight**, until actual work settles even on failure.

Successes and failures count equally. Rejected attempts never extend a window or start a use case.
Malformed credentials retain `400` and do not start hashing or consume quota. Admission rejection
returns the standard `429 Too Many Requests` envelope with `Retry-After` in positive whole seconds:
remaining blocking window time, or a 1-second hint when only concurrency is full. This is not a
completion promise. Browsers can read the header through CORS; other routes and preflight are unchanged.

Keys use the validated lowercase username, never forwarded IP headers; proxy trust is unchanged.
The global window also bounds active username buckets to at most 30. Counters reset on restart and
are not shared across instances. An attacker can exhaust the global quota for everyone; this
availability tradeoff bounds work on the current instance without a distributed store. Scaling to
multiple instances requires shared admission control. No new dependency or credential policy is added.

### API documentation

Run `SWAGGER_ENABLED=true npm run start:dev`, then open [Swagger UI](http://localhost:3000/docs) or fetch the [OpenAPI JSON](http://localhost:3000/docs-json). If you changed `PORT`, use that port instead.

The reference is generated from the active controllers and lists only implemented routes. To try authenticated routes, use **Authorize** with a development JWT. The UI does not persist it across browser sessions. Enable documentation only on an instance intended to expose it: anyone with network access to that instance can read the reference.

### Provision the first administrator (UC-006)

Run this once as a database operator. Public registration always creates a player.
Use an explicitly named database in `MONGODB_URI` from your approved secret source;
this command does not load a local `.env` file. The target must have an unsharded
`users` collection with the existing unconditional unique `{ username: 1 }`
index. The command does not provision or modify indexes.

Build the CLI with `npm run build`. Send a single password line (up to 4 KiB,
including its line ending) from a private input stream, never from an argument
or an exported password variable. For example, in zsh or bash, with
`MONGODB_URI` already set to the intended target:

```sh
(
  set +x
  set +a
  unset admin_password || exit 1
  printf 'New administrator password: ' >&2
  IFS= read -rs admin_password || exit 1
  printf '\n' >&2
  printf '%s\n' "$admin_password" | npm run --silent bootstrap:admin -- first_admin
)
```

Only a confirmed insert succeeds (exit 0); malformed input returns 2 and a
prerequisite, conflict or storage failure returns 1. An existing account is
never promoted or overwritten. If the command cannot confirm the outcome,
check the target database before retrying. Sign in using the normal login
endpoint after successful setup.

### Progress storage (UC-008)

Progress uses one document per user and game. Before enabling progress writes,
provision a completed, visible, non-sparse and non-partial unique index on
(userId ascending, gameId ascending) with simple collation in the progress
collection. Keep that index in place while saves are enabled. The application
never creates or changes it. MongoDB must accept the exact index for the write
path's initial read; catalog listing alone is not enough.

`GET /progress`, `GET /progress/:gameId` and `PUT /progress/:gameId` all require JWT authentication.
Synchronization validates variant/level membership and combines progress according to the registered model.
A no-change synchronization preserves its timestamp and revision. Ordinary reads do not provision indexes or require write-readiness checks.

### Scores and leaderboard (UC-010 / UC-011)

`POST /scores` accepts a finished attempt and returns the retained personal best, not necessarily the submitted score.
An equal or lower result preserves the record and achievement time. The player identity comes from the JWT, never the request body.

`GET /leaderboard/:gameId` also requires JWT authentication. It reads the shared ranking, not just the caller's scores.
For level rankings, supply a `levelId` belonging to the game; for game-wide rankings, omit it.
The decimal `limit` is 1–100 and defaults to 10. Higher scores rank first, then earlier achievement times.
Exact score/time ties share competition positions, for example 1, 1, 3.
Entries expose only rank, current username, score and achievement time. A selected invalid record fails the complete read without partial entries.

Provision the score indexes outside request handling:

| Collection | Index | Purpose |
| --- | --- | --- |
| `personal_bests` | Unique `{ gameId: 1, levelId: 1, userId: 1 }`, simple collation | One personal best per ranking and player; required by score writes |
| `personal_bests` | Non-unique `{ gameId: 1, levelId: 1, score: -1, achievedAt: 1, userId: 1 }`, simple collation, name `leaderboard_order` | Supports ordered ranking reads |

Game-wide records store `levelId: null`. The unique score index must be completed, visible, non-sparse and non-partial; MongoDB must accept its exact hint before a write proceeds.
The schema disables automatic collection and index creation. Ranking reads do not create, repair or verify the ordered index.
Historical hinted disposable-database explain checks showed that index could supply the order; they did not prove the unhinted planner always selects it. Those checks are not retained in the current suite.

Administrative level writes separately require the unique `{ gameId: 1, order: 1 }` index with simple collation.
This quick start does not provision production indexes or run the administrator command against a real database.

## Tests

The retained suite covers domain and application rules through Object Mother -> Test API -> clean Given/When/Then stories.
See [the testing guide](test/support/README.md) for its subject boundaries and coverage limits.

~~~bash
npm test            # domain and application business-rule tests (Vitest)
npm run test:architecture
npm run test:integration
npm run test:seed
npm run test:seed:fit
npm run lint        # oxlint, including the layer dependency rule
npm run typecheck
npm run build
~~~

Business-unit stories remain free of database and network I/O. Separate runners cover dependency-boundary checks, selected real MongoDB/HTTP integration scenarios (including all seven authentication-admission regressions), and the Fit and Sort seed commands. Disposable-Mongo runners use MongoMemoryServer 12.0.0 and may download its default MongoDB 8.3.16 binary on their first run. This does not update Atlas or the production driver; see the [test database maintenance record](docs/ai/change-records/fix__test-mongodb-security.md).
CI runs commit-message checks, lint, typecheck, business units, architecture, integration, both dedicated seed suites and build.

This is selected regression coverage, not exhaustive endpoint, authentication, concurrency or infrastructure-failure coverage. The former broad E2E runner remains removed.
All production behavior and API contracts remain unchanged.

### Development build tooling

Nest CLI is pinned at 12.0.14. One low-severity minimatch advisory remains in this development
chain; production is audited separately. See the [CLI maintenance record](docs/ai/change-records/fix__dev-cli-security.md).

## Seed the default Hexa Fit levels

Run `npm run build`, then `npm run seed:fit` with `MONGODB_URI` set in the process
environment. Existing IDs are preserved by default. Set `SEED_REPLACE=true` only
when replacement of existing level content is intended.

The seed checks the existing full, non-partial, non-sparse unique `{ gameId: 1, order: 1 }`
index on `levels` before writing. It does not create, remove or reconcile indexes,
and does not manage progress or personal-best collections. Index preparation must
be reviewed separately; do not add the content seed to application startup.

Exit codes: `0` means complete success, `1` means failure, and `2` means missing
configuration. An occupied order or unconfirmed replacement is a failure, not an
idempotent skip. Earlier writes can remain after failure; inspect the diagnostic
before retrying. The command does not provide an all-or-nothing transaction.

Run `npm run test:seed:fit` for the focused Mother -> Test API -> clean-story checks
and disposable-Mongo command checks. CI runs this suite explicitly, independently
of business-unit/integration discovery and of the separate Sort seed runner.

## Seed the default Hexa Sort levels

Run `npm run build`, then `npm run seed:sort`. The command uses `MONGODB_URI` and
preserves existing level IDs by default. Use `npm run seed:sort -- --replace`
(or `SEED_REPLACE=true`) only when replacement of existing level content is intended.

An operator must prepare the full, non-partial, non-sparse unique `{ gameId: 1, order: 1 }`
index on `levels` separately. The seed checks that prerequisite before writing; it never
creates, drops or reconciles indexes and does not manage progress or personal-best indexes.
Review index preparation separately before running against a shared database.

Exit codes: `0` means the seed completed, `1` means failure, and `2` means missing
configuration. An occupied order or an unconfirmed replacement is a failure, not an
idempotent skip. Earlier writes may remain after a failure; inspect the reported conflict
before retrying. Default retries preserve already existing IDs.

Run `npm run test:seed` for the dedicated Mother -> Test API -> clean-story seed checks
and disposable-Mongo command checks. CI runs this command explicitly, independently of
business-unit and integration discovery. It works alongside the classroom test runners;
no network/database I/O is added to business-unit scenarios.

## AI Usage

See [AI_USAGE.md](AI_USAGE.md).

## Contributing

- Branch from `main` and open a pull request; direct pushes to `main` are blocked.
- The backend uses `main` as its integration branch and does not maintain a `dev` branch. The client
  repository has its own workflow; this backend policy does not change it.
- The required `checks` CI job must pass before integration. Review by another team member is
  recommended, but GitHub does not require an approving review. Administrator bypass is disabled.
- Integrate approved pull requests using merge commits, preserving their individual commits. Do not squash or rebase merge.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) in English:
  `type(scope): lowercase imperative summary`, for example `feat(auth): add login endpoint`.
  Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- commitlint checks every message: locally through a Git `commit-msg` hook (installed by `npm install`)
  and in CI for every commit of a pull request.

## License

Academic project. License decision pending team approval.
