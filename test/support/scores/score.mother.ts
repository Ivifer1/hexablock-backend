import { GameId } from '../../../src/domain/game/game-id.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { AchievedAt } from '../../../src/domain/score/achieved-at.js';
import { PersonalBest } from '../../../src/domain/score/personal-best.js';
import { RankingScope } from '../../../src/domain/score/ranking-scope.js';
import { Score } from '../../../src/domain/score/score.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import { LevelMother } from '../levels/level.mother.js';

export interface ScoreAttemptFixture {
  readonly playerId: UserId;
  readonly gameId: GameId;
  readonly score: Score;
  readonly levelId: Optional<LevelId>;
}

export class ScoreMother {
  static achievedResult(score: number, time: string) {
    return {
      score: Score.of(score),
      achievedAt: AchievedAt.of(new Date(time)),
    };
  }

  static firstTime(): string {
    return '2026-11-25T12:00:00.000Z';
  }

  static laterTime(): string {
    return '2026-11-25T12:01:00.000Z';
  }

  static gameAttempt(): ScoreAttemptFixture {
    return {
      playerId: UserId.of('player-1'),
      gameId: GameId.of('score-game'),
      score: Score.of(130),
      levelId: Optional.empty(),
    };
  }

  static levelAttempt(): ScoreAttemptFixture {
    return {
      ...ScoreMother.gameAttempt(),
      gameId: GameId.of('level-game'),
      levelId: Optional.of(LevelId.of('demo-001')),
    };
  }

  static gameRecord(score = 120): PersonalBest {
    return ScoreMother.record(
      ScoreMother.gameAttempt(),
      score,
      ScoreMother.firstTime(),
    );
  }

  static levelRecord(score = 120): PersonalBest {
    return ScoreMother.record(
      ScoreMother.levelAttempt(),
      score,
      ScoreMother.firstTime(),
    );
  }

  static record(
    input: ScoreAttemptFixture,
    score: number,
    time: string,
  ): PersonalBest {
    const scope = input.levelId.isPresent()
      ? RankingScope.forLevel(input.gameId, input.levelId.get())
      : RankingScope.forGame(input.gameId);
    return PersonalBest.record(
      input.playerId,
      scope,
      Score.of(score),
      AchievedAt.of(new Date(time)),
    );
  }

  static submission(
    score: number,
    game: string,
    level?: string,
  ): ScoreAttemptFixture {
    return {
      playerId: UserId.of('player-1'),
      gameId: GameId.of(game),
      score: Score.of(score),
      levelId:
        level === undefined ? Optional.empty() : Optional.of(LevelId.of(level)),
    };
  }

  static level(gameId = 'level-game') {
    const base = LevelMother.singleCellFit();
    return LevelMother.fitCandidate({
      ...base,
      id: 'demo-001',
      gameId,
    });
  }
}
