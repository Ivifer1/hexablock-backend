# Online match integration tests

`matches.spec.ts` exercises authenticated HTTP routes and real persistence for match admission,
readiness, concurrent creation/reporting, reconnects, deadlines, abandonment, validation and
stored results. `MatchHttpTestAPI` owns the disposable MongoDB-backed application lifecycle and
resets scenario data between tests.

Run with `npm run test:integration`. This suite uses a disposable local MongoDB process only; it
does not contact a deployed service or use real project data. See the [online match catalogue](../../README.md).
