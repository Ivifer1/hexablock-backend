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
| Application | Coordinate use cases (`IUseCase`), policies, AOP decorators, and ports. | `RegisterUseCase`, `SyncPlayerProgressUseCase`, `LoggingTimingUseCaseDecorator`, `IRankingScopePolicy`, `IMatchRepository` |
| Adapters | Translate HTTP and persistence data; implement application contracts. | HTTP controllers, Mongo repositories, `JwtTokenIssuer`, `StructuredUseCaseLogger` |
| Infrastructure | Configure the runtime and inject concrete implementations. | `AppModule`, `AuthModule`, `MatchesModule`, database connection and HTTP/OpenAPI setup |

For example, online-match application logic depends on `IMatchRepository`, while the Mongo adapter implements that contract. The composition root wires them together; the domain does not depend on HTTP or MongoDB.

![Backend Clean Architecture overview](docs/diagrams/backend-clean-architecture.png)

[Open the detailed backend Clean Architecture diagram (`clean Back det`) in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp#%7B%22pageId%22%3A%22Q1XLDrY5sX-16UKSSS2u%22%7D) · [Open all HexaBlock diagrams in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp) · [View `.drawio` file on Google Drive](https://drive.google.com/file/d/1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp/view)

The four layers separate business rules, use-case orchestration, external adapters and runtime configuration. Dependencies point inward; arrows do not represent HTTP request order. The image is a simplified overview, while the link opens the detailed view.

Editable source for all three backend views: [backend-diagrams.drawio](docs/diagrams/backend-diagrams.drawio). Open it in diagrams.net to edit the class diagram or either Clean Architecture view.

## Game data and extensibility

The backend stores and validates game data; the mobile client owns the game engine and level builder. Level definitions share a common format and use a `gameId`-specific section. See the [level format](docs/specs/level-format.md) and [extensibility guide](docs/EXTENSIBILITY.md).

## Design patterns

| Pattern | Example | Purpose |
| --- | --- | --- |
| Strategy | [Level section validators](src/domain/level/level-section-validator.ts), [Ranking scope policies](src/application/ranking/ranking-scope-policy.ts) | Apply variant-specific level rules (`ILevelSectionValidator`) and game-wide vs. per-level ranking scopes (`IRankingScopePolicy`) polymorphically without `if/switch` branches. |
| Decorator | [Logging/timing AOP decorator](src/application/decorators/logging-timing-use-case.decorator.ts) | Wrap any `IUseCase<TInput, TOutput>` with structured start/success/error logging and execution timing without external AOP libraries. |
| Adapter | [JWT token issuer](src/adapters/security/jwt-token-issuer.ts), [Structured use-case logger](src/adapters/system/structured-use-case-logger.ts) | Keep NestJS JWT and logging details outside the application layer behind `ITokenIssuer`, `ITokenVerifier`, and `IUseCaseLogger`. |
| Repository | [User repository port](src/application/ports/user-repository.ts) and [Mongo adapter](src/adapters/persistence/mongo/mongo-user.repository.ts) | Separate persistence intent from MongoDB implementation. |
| Registry | [Game catalog](src/application/game-catalog.ts) | Resolve progress models and polymorphic `IRankingScopePolicy` strategies by game. |

Strategy delegates section rules through `section.validate(level, topology)` in [LevelValidator](src/domain/level/level-validator.ts) and resolves ranking scopes polymorphically through `catalog.rankingPolicyFor(gameId).resolve(gameId, levelId, levels)` in [SubmitScoreUseCase](src/application/use-cases/submit-score.use-case.ts) and [QueryLeaderboardUseCase](src/application/use-cases/query-leaderboard.use-case.ts):

```ts
// GoF Strategy — src/application/ranking/ranking-scope-policy.ts
export interface IRankingScopePolicy {
  resolve(
    gameId: GameId,
    levelId: Optional<LevelId>,
    levels: Pick<ILevelRepository, 'findById'>,
  ): Promise<RankingScope>;
}
```

```ts
// GoF Decorator (Library-Free AOP) — src/application/decorators/logging-timing-use-case.decorator.ts
export class LoggingTimingUseCaseDecorator<TInput, TOutput>
  implements IUseCase<TInput, TOutput>
{
  async execute(input: TInput): Promise<TOutput> {
    const startedAtMs = this.clock.now().getTime();
    this.logger.info('use_case.start', { operation: this.operationName });
    try {
      const result = await this.inner.execute(input);
      this.logger.info('use_case.success', {
        operation: this.operationName,
        durationMs: Math.max(0, this.clock.now().getTime() - startedAtMs),
      });
      return result;
    } catch (error) {
      this.logger.error('use_case.error', {
        operation: this.operationName,
        durationMs: Math.max(0, this.clock.now().getTime() - startedAtMs),
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
}
```

The [JWT adapter](src/adapters/security/jwt-token-issuer.ts) implements both `ITokenIssuer` and `ITokenVerifier` and delegates token verification to `this.jwt.verifyAsync<Record<string, unknown>>(token, { algorithms: [ALGORITHM] })`.
Repository and Registry describe architectural roles, not additional GoF patterns.

## SOLID principles

| Principle | Example from the code | Why it applies |
| --- | --- | --- |
| Single responsibility | [AuthController](src/adapters/http/auth/auth.controller.ts): `this.registerUser.execute(parseCredentials(body))` | HTTP mapping stays in the controller; registration is coordinated separately and logging/timing is isolated in `LoggingTimingUseCaseDecorator`. |
| Open/closed | [LevelValidator](src/domain/level/level-validator.ts): `registerSection(gameId, validator)` & [GameCatalog](src/application/game-catalog.ts): `rankingPolicyFor(game)` | New level sections and ranking scope policies (`IRankingScopePolicy`) are registered at composition time without modifying validation or ranking workflows. |
| Liskov substitution | [LevelValidator](src/domain/level/level-validator.ts): `section.validate(level, topology)` & [IRankingScopePolicy](src/application/ranking/ranking-scope-policy.ts): `policy.resolve(...)` | Fit/Sort validators and `GameWideRankingScopePolicy`/`PerLevelRankingScopePolicy` substitute interchangeably under their shared contracts. |
| Interface segregation | [GameCatalog](src/application/game-catalog.ts) (`IGameProgressCatalog` vs. `IGameRankingCatalog`) & [token-issuer.ts](src/application/ports/token-issuer.ts) (`ITokenIssuer` vs. `ITokenVerifier`) | Consumers depend only on the capability they need—for instance, `JwtAuthGuard` depends exclusively on `ITokenVerifier`, never on token issuance. |
| Dependency inversion | [RegisterUseCase](src/application/use-cases/register.use-case.ts): `private readonly users: IUserRepository` & [JwtAuthGuard](src/adapters/http/auth/jwt-auth.guard.ts): `ITokenVerifier` | Application logic and guards depend on application-owned ports, not Mongoose or NestJS `JwtService`. |

## Class diagram

![Backend class diagram](docs/diagrams/backend-class-diagram.png)

[Open the backend class diagram in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp#%7B%22pageId%22%3A%22ohtHQnBJqhIM9AYlLj_3%22%7D)

Selected classes and interfaces model accounts, levels, progress, rankings, friendships and online matches. Their relationships highlight interchangeable strategies and the contracts connecting use cases to external adapters.

## AOP

Cross-cutting concerns are separated without external AOP libraries using two complementary SOLID mechanisms:

- **Use-case Decorator AOP ([`LoggingTimingUseCaseDecorator`](src/application/decorators/logging-timing-use-case.decorator.ts)):** implements the generic [`IUseCase<TInput, TOutput>`](src/application/use-case.ts) contract and wraps use cases (`RegisterUseCase`, `LoginUseCase`, `GetCurrentUserUseCase` in [`AuthModule`](src/infrastructure/auth/auth.module.ts)) to record execution duration via `IClock` and emit structured start/success/error logs via [`IUseCaseLogger`](src/application/ports/logger.ts) ([`StructuredUseCaseLogger`](src/adapters/system/structured-use-case-logger.ts)). Because every backend use case conforms to `IUseCase<TInput, TOutput>`, the decorator composes transparently around any use case at the infrastructure boundary.
- **HTTP Guards & Exception Filters:** JWT authentication ([`JwtAuthGuard`](src/adapters/http/auth/jwt-auth.guard.ts) via `ITokenVerifier`), role authorization, and centralized HTTP error translation remain decoupled from domain and application logic.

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

Interactive OpenAPI / Swagger documentation is served automatically at `http://localhost:3000/docs` (raw JSON schema at `http://localhost:3000/docs-json`, configured in [`configure-openapi.ts`](src/infrastructure/http/configure-openapi.ts)).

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
