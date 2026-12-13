# Layer 4 — Frameworks & Infrastructure

Entrypoints, configuration and composition roots that assemble the application with concrete framework and adapter implementations.

## Current responsibilities

| Area | Examples | Responsibility |
| --- | --- | --- |
| HTTP startup | `main.ts`, `http/configure-app.ts` | Start NestJS, configure the business route prefix and HTTP parsing/error handling |
| API documentation | `http/configure-openapi.ts` | Enable Swagger only through explicit configuration and generate it from controller metadata |
| Configuration | `config/`, `database/` | Read required database/JWT settings and connect Mongoose |
| Application wiring | `AppModule`, `AuthModule`, `LevelsModule`, `ProgressModule`, `ScoresModule`, `LeaderboardModule`, `FriendsModule`, `MatchesModule` | Bind use cases, ports, HTTP adapters and persistence implementations |
| Construction | `levels/create-level-validator.ts`, `levels/create-level-repository.ts` | Assemble section/topology strategies and repository mapping |
| Variant registration | `ProgressModule` and `GameCatalog` wiring | Supply one variant registration with separate progress/ranking capabilities and reuse it across modules |
| Online wiring | `matches/matches.module.ts` | Inject match storage, clock, seed source and the eligible Sort game registration |
| Operator entrypoint | `bootstrap/` | Parse private password input, assemble the first-administrator command and report its outcome |

## Dependency and boundary rules

- May depend on every inner layer. Nothing inward may depend on this layer or its NestJS modules/tokens.
- Select concrete implementations and inject ports here; keep business rules in domain/application and external translation in adapters.
- Do not duplicate variant lists for progress, score submission and leaderboard reads.
- Wire authentication admission control in the auth module; its in-memory quotas are per application instance, not a distributed limit.
- Keep secrets in approved runtime configuration, never in source, documentation examples or committed environment files.
- Preserve explicit operator boundaries: the administrator command does not load the server's `.env`, promote an existing user or provision its prerequisite indexes.
- Progress and personal-best schemas disable automatic collection/index creation. Wiring models is not production index provisioning; do not add request-time setup as a convenience.

## Verification and operations

The [root README](../../README.md) documents startup variables, development commands and prerequisites for explicit operator actions.
The [API contract](../../docs/specs/api-contract.md) describes the wired routes.
Separate integration and seed runners exercise selected configured HTTP/database flows with disposable MongoDB. Unit results alone do not certify module wiring; these checks do not certify deployment or production database provisioning.
