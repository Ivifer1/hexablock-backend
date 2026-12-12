import { expect } from 'vitest';
import { MatchAccess } from '../../../src/application/use-cases/matches/match-access.js';
import {
  GetMatch,
  ReportMatchScore,
} from '../../../src/application/use-cases/matches/match-actions.js';
import { ScoreSequence } from '../../../src/domain/matches/match-values.js';
import { Score } from '../../../src/domain/score/score.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import { MatchMother } from './match.mother.js';

export class RacingReportsTestAPI {
  private readonly ana = UserId.of('ana');
  private readonly luis = UserId.of('luis');
  private stored = MatchMother.waiting()
    .ready(this.ana, MatchMother.instant())
    .ready(this.luis, MatchMother.instant());
  private elapsed = 182999;
  private secondAttemptAt = 182999;
  private outcome!: PromiseSettledResult<unknown>[];

  private readonly access = new MatchAccess(
    {
      findFor: async (_id, actor) => {
        this.stored.player(actor);
        return Optional.of(this.stored);
      },
      create: async () => false,
      listOpen: async () => [],
      replace: async (next, expected) => {
        // Both callers see the original revision before the first write lands.
        await Promise.resolve();
        if (expected.toNumber() !== this.stored.revision.toNumber())
          return false;
        this.stored = next;
        this.elapsed = this.secondAttemptAt;
        return true;
      },
    },
    { now: () => MatchMother.instant(this.elapsed) },
  );

  givenDeadlineDuringRetry() {
    this.secondAttemptAt = 183000;
    return this;
  }

  private report(
    actor: UserId,
    total: number,
    finished: boolean,
    sequence = 1,
  ) {
    return new ReportMatchScore(this.access).execute({
      id: this.stored.id,
      actor,
      report: {
        score: Score.of(total),
        sequence: ScoreSequence.of(sequence),
        finished,
      },
    });
  }

  async whenScoresRace() {
    this.outcome = await Promise.allSettled([
      this.report(this.luis, 85, false),
      this.report(this.ana, 90, true),
    ]);
  }

  thenBothScoresRemain() {
    expect(this.outcome.map((result) => result.status)).toEqual([
      'fulfilled',
      'fulfilled',
    ]);
    expect(this.stored.closed).toBe(false);
    expect(
      this.stored.players.map((p) => [p.score.toNumber(), p.finished]),
    ).toEqual([
      [90, true],
      [85, false],
    ]);
  }

  async whenFrozenLeaderTriesToReopen() {
    const revision = this.stored.revision.toNumber();
    for (const sequence of [1, 2]) {
      await expect(
        this.report(this.ana, 100, false, sequence),
      ).rejects.toMatchObject({ code: ErrorCode.MatchConflict });
    }
    expect(this.stored.revision.toNumber()).toBe(revision);
  }
  async thenFrozenLeaderWinsAtDeadline() {
    this.elapsed = 183000;
    const { match } = await new GetMatch(this.access).execute({
      id: this.stored.id,
      actor: this.luis,
    });
    expect(match.closed).toBe(true);
    expect(match.players.map((p) => p.score.toNumber())).toEqual([90, 85]);
    expect(match.winner().get().toString()).toBe('ana');
  }

  thenOnlyTimelyScoreCounts() {
    expect(this.outcome).toMatchObject([
      { status: 'fulfilled' },
      { status: 'rejected', reason: { code: ErrorCode.MatchConflict } },
    ]);
    expect(
      this.stored.players.map((player) => player.score.toNumber()),
    ).toEqual([0, 85]);
    expect(this.stored.closed).toBe(true);
    expect(this.stored.winner().get().toString()).toBe('luis');
  }
}
