---
paths:
  - "test/**"
  - "src/**/*.spec.ts"
  - "src/**/*.e2e-spec.ts"
---
# Testing rules

## Purpose and scope

- Balance the four pillars: regression protection, resistance to refactoring, fast feedback and maintainability.
- Test WHAT the system does (public behaviour and business rules), never HOW it is implemented.
- Derive scenarios from approved specs: main flow -> happy path; each alternative/exception flow -> scenario;
  business rules and postconditions -> observable assertions. Include the `UC-###` in `describe` where applicable.
- Name tests `should_<expected_result>_when_<condition>`; keep one behaviour per test.
- Make Given/When/Then visible with `// Given (Arrange)`, `// When (Act)`, `// Then (Assert)`.
  These are the same three phases as AAA, not an additional lifecycle; existing AAA labels remain equivalent.

## Three-layer test architecture

1. **Clean tests:** readable Given/When/Then stories using business inputs and observable results. The only entry
   point for constructing or exercising the SUT is its Testing API/Builder. Do not import production domain or
   infrastructure classes to construct entities, value objects, services or dependencies in `it`/`describe`.
2. **Testing API and data builders:** centralize reusable test support under `test/support/`, grouped by subject.
   Use a focused `[Domain]TestAPI` or `[Component]TestBuilder` per subject, not one application-wide mega-helper.
   This layer owns construction and wiring, so constructor changes are repaired here rather than in every test.
   Static Object Mothers supply named business examples (e.g. `UserMother.registeredPlayer()`); the API/Builder
   uses them instead of manual entity/value-object construction in the clean test. Reuse existing helpers before
   adding another abstraction. Mothers return fresh data; never share mutable scenario state between tests.
3. **SUT and doubles:** exercise the real subject through its public interface; replace external ports with
   focused in-memory fakes, stubs or mocks. Keep production construction and technical adapters out of clean tests.

- Use fluent business-language Given/build methods returning `this`; await asynchronous When operations
  (which may return `Promise<this>`) before asserting. Do not chain past an unresolved promise.
- Prefer names such as `givenRegisteredPlayer` and `whenProgressIsSynced`, not `setFlagTrue` or `wireRepository`.
  Keep identifiers and committed test code in English.
- The API exposes observable outputs, state, errors and contract-relevant effects for Then assertions; it must not
  reimplement business rules, manufacture success or calculate expected results with the same logic under test.
- Never access private/protected members, cast around visibility or spy on internal methods, even inside helpers.
  Assert values and behaviour, not object identity, constructor signatures or incidental invocation counts.
  Check identity only if identity itself is an explicit public contract. Prefer state over interactions; verify
  interactions only when that interaction is the observable contract, not an implementation choice.

## Fast feedback and isolation

- Business unit scenarios must cause no disk, network or database I/O through the SUT, helpers, doubles,
  setup or import side effects. Replace database, HTTP, storage and messaging ports with fast in-memory doubles;
  inject deterministic clocks/random sources when needed. A real in-memory database server is integration infrastructure.
- Runner module loading and source-reading architecture/static checks are not business-unit I/O. Keep those checks
  identifiable; they do not authorize real I/O in business unit scenarios.
- Run real-I/O integration/E2E scenarios through a separately configured runner, excluded from the unit selection.
  Use disposable isolated resources only; never live services, personal accounts or real project databases.
- These instructions guide authors and reviewers; they are not a runtime I/O sandbox or a measured speed guarantee.

## Verification and adoption

- Before accepting a changed test, temporarily break its targeted rule and observe failure for the right reason;
  restore the implementation afterwards. Also check that an equivalent public implementation remains accepted.
- Remove structural assertions only when replacing them with observable contract coverage; never skip, delete or
  weaken a test just to make the suite pass. Preserve all still-valid business rules and failure postconditions.
- Apply this policy to new/changed tests in the authorized scope. Existing suites are not automatically migrated
  or certified compliant; record remaining gaps separately rather than silently changing unrelated tests.

## Backend-specific checks

- Use hand-written in-memory port fakes where suitable (for example `Map`-based repositories) and fake clocks.
- Backend scope is data contracts and persistence, never game physics or board resolution.
- Unit and architecture checks: `npm test`. Integration/E2E: `npm run test:e2e`, using real repository adapters
  with disposable MongoDB. Keep `*.int-spec.ts` and `*.e2e-spec.ts` out of the business-unit selection.
- E2E checks cover endpoint responses, authentication allowed/denied, validation, `gameId` filtering and
  per-level ranking through public HTTP contracts, not private controller/service members.
