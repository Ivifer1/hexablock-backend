# HexaBlock Suite — Backend

[![CI](https://github.com/Ivifer1/hexablock-backend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ivifer1/hexablock-backend/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-business%20%7C%20architecture%20%7C%20integration-blue)](#tests)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

REST API for HexaBlock Suite. It manages player accounts, saved progress, personal bests, leaderboards and level definitions.

**Stack:** Node.js 24 · TypeScript · NestJS · MongoDB · Mongoose

## Architecture

The backend follows Clean Architecture. Dependencies point inward: infrastructure → adapters → application → domain.

<!-- Architecture diagram: add the exported diagram here. -->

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

## Diagrams

<!-- Class diagram: add the exported image here. Editable source belongs in docs/. -->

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
