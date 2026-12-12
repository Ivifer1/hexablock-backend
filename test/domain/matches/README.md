# Online match domain tests

`match.spec.ts` describes match rules as business scenarios through `MatchTestAPI`: score
reports and undo, no-moves outcomes, deadline wins and draws, abandonment, and rejected late or
stale reports. The API and `MatchMother` keep domain construction out of the stories.

Run with `npx --no-install vitest run test/domain/matches`. These are in-memory domain tests; they
do not exercise HTTP or persistence.
