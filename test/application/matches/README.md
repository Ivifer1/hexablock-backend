# Online match application tests

`create-match.spec.ts` covers accepted-friend invitations and rejection cases. `racing-reports.spec.ts`
covers concurrent score/no-moves reports, the first accepted loss, and retries against a closed
result. Subject-specific Test APIs supply in-memory repositories and a controlled clock.

Run with `npx --no-install vitest run test/application/matches`. These tests do not use MongoDB or
HTTP; persistence-level concurrency is covered only by the separate integration suite where listed.
