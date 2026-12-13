# HexaBlock Suite — Backend

[![CI](https://github.com/Ivifer1/hexablock-backend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ivifer1/hexablock-backend/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-business%20%7C%20architecture%20%7C%20integration-blue)](#tests)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

REST API for HexaBlock Suite. It manages player accounts, saved progress, personal bests, leaderboards, level definitions, friendships and online Hexa Sort matches.

**Stack:** Node.js 24 · TypeScript · NestJS · MongoDB · Mongoose

## Architecture

The backend follows Clean Architecture. Dependencies point inward: infrastructure → adapters → application → domain.

| Layer | Responsibility | Examples |
| --- | --- | --- |
| Domain | Business rules and state transitions, independent of frameworks. | `User`, `Friendship`, `Level`, `Progress`, `Match` |
| Application | Coordinate use cases and declare the contracts they require. | `RegisterUseCase`, `SyncPlayerProgressUseCase`, `MatchAccess`, `IMatchRepository` |
| Adapters | Translate HTTP and persistence data; implement application contracts. | HTTP controllers, Mongo repositories, `JwtTokenIssuer` |
| Infrastructure | Configure the runtime and inject concrete implementations. | `AppModule`, `MatchesModule`, database connection and HTTP setup |

For example, online-match application logic depends on `IMatchRepository`, while the Mongo adapter implements that contract. The composition root wires them together; the domain does not depend on HTTP or MongoDB.

![Backend Clean Architecture overview](docs/diagrams/backend-clean-architecture.png)

[Open the detailed backend architecture diagram in diagrams.net](https://app.diagrams.net/#G17rOrqKWOJ-b48e29VrnZKQjL8Ems_jBf#%7B%22pageId%22%3A%22tg3XViys7dLc70BvLtuJ%22%7D)

The four layers separate business rules, use-case orchestration, external adapters and runtime configuration. Dependencies point inward; arrows do not represent HTTP request order. The image is a simplified overview, while the link opens the detailed view.

Editable source for all three backend views: [backend-diagrams.drawio](docs/diagrams/backend-diagrams.drawio). Open it in diagrams.net to edit the class diagram or either Clean Architecture view.

## Game data and extensibility

The backend stores and validates game data; the mobile client owns the game engine and level builder. Level definitions share a common format and use a `gameId`-specific section. See the [level format](docs/specs/level-format.md) and [extensibility guide](docs/EXTENSIBILITY.md).

## Design patterns

| Pattern | Example | Purpose |
| --- | --- | --- |
| Strategy | [Level section validators](src/domain/level/level-section-validator.ts) | Apply variant-specific rules through a shared contract. |
| Adapter | [JWT token issuer](src/adapters/security/jwt-token-issuer.ts) | Keep the NestJS JWT service outside the application layer. |
| Repository | [User repository port](src/application/ports/user-repository.ts) and [Mongo adapter](src/adapters/persistence/mongo/mongo-user.repository.ts) | Separate persistence intent from MongoDB implementation. |
| Registry | [Game catalog](src/application/game-catalog.ts) | Resolve progress and ranking capabilities by game. |

Strategy delegates section rules through `section.validate(level, topology)` in [LevelValidator](src/domain/level/level-validator.ts). Fit and Sort supply the matching implementation without duplicating common validation.

The [JWT adapter](src/adapters/security/jwt-token-issuer.ts) implements the application port and delegates token verification to `this.jwt.verifyAsync<Record<string, unknown>>(token, { algorithms: [ALGORITHM] })`.
Repository and Registry describe architectural roles, not additional GoF patterns.

## SOLID principles

| Principle | Example from the code | Why it applies |
| --- | --- | --- |
| Single responsibility | [AuthController](src/adapters/http/auth/auth.controller.ts): `this.registerUser.execute(parseCredentials(body))` | HTTP mapping stays in the controller; registration is coordinated separately. |
| Open/closed | [LevelValidator](src/domain/level/level-validator.ts): `registerSection(gameId: GameId, validator: ILevelSectionValidator)` | Register section strategies without changing the common validation workflow. |
| Liskov substitution | [LevelValidator](src/domain/level/level-validator.ts): `section.validate(level, topology)` | Fit and Sort honor the same contract for their respective registered sections. |
| Interface segregation | [Progress catalog](src/application/game-catalog.ts): `modelFor(game: GameId): IProgressModel` | Progress consumers do not depend on the separate ranking capability. |
| Dependency inversion | [RegisterUseCase](src/application/use-cases/register.use-case.ts): `private readonly users: IUserRepository` | Application logic depends on a port, not Mongoose. |

## Class diagram

![Backend class diagram](docs/diagrams/backend-class-diagram.png)

[Open the backend class diagram in diagrams.net](https://app.diagrams.net/#G17rOrqKWOJ-b48e29VrnZKQjL8Ems_jBf#%7B%22pageId%22%3A%22bA3dI0S3Rlv8KZvRCTP8%22%7D)

Selected classes and interfaces model accounts, levels, progress, rankings, friendships and online matches. Their relationships highlight interchangeable strategies and the contracts connecting use cases to external adapters.

## AOP

HTTP authentication, authorization and error translation are centralized in guards and filters. The generic game-use-case AOP implementation belongs to the mobile client; these HTTP mechanisms are not presented as custom use-case decorators.

## Getting started

**Requirements:** Node.js 24, npm and a development MongoDB database.

```bash
npm ci
cp .env.example .env
```

Set `MONGODB_URI` to the intended development database and replace `JWT_SECRET` with a secret of at least 32 bytes. Then run:

```bash
npm run start:dev
curl http://localhost:3000/health
```

Never commit `.env`, credentials or tokens. See the [API contract](docs/specs/api-contract.md) for available routes.

## Tests

```bash
npm test
npm run test:architecture
npm run test:integration
npm run test:seed:fit
npm run test:seed
npm run lint
npm run typecheck
npm run build
```

`npm test` runs domain, application and retained technical tests without a database or network through the test subjects. Business scenarios use Given/When/Then, with Object Mothers supplying examples and Testing APIs handling setup and assertions.

- [Test cases](test/README.md): Given/When/Then tables, expected outcomes and links to the reviewed scenarios.
- [Test support guide](test/support/README.md): folder organization and the responsibilities of Mothers, Testing APIs and clean tests.

Architecture checks, HTTP/persistence integration and Fit/Sort seed tests run through their separate commands above. Integration uses disposable MongoDB and may download its binary; it never uses the production database.

## AI usage

See [AI_USAGE.md](AI_USAGE.md) for the project’s AI-use record.

## Contributing

Work on a branch and open a pull request to `main`. Use Conventional Commits in English, for example `docs(readme): clarify test commands`. Merge pull requests with a merge commit after CI passes; do not push directly to `main`.

## License

Licensed under the [MIT License](LICENSE).
