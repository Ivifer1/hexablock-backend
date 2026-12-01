import { GameId } from '../../../src/domain/game/game-id.js';
import { SectionKey } from '../../../src/domain/level/section-key.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { AchievedAt } from '../../../src/domain/score/achieved-at.js';
import { PersonalBest } from '../../../src/domain/score/personal-best.js';
import { RankingScope } from '../../../src/domain/score/ranking-scope.js';
import { Score } from '../../../src/domain/score/score.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import type { SubmitScoreInput } from '../../../src/application/use-cases/submit-score.use-case.js';
import { levelFrom } from '../../domain/level/level-fixture.js';

export class ScoreMother {
  static firstTime(): string {
    return '2026-11-25T12:00:00.000Z';
  }

  static laterTime(): string {
    return '2026-11-25T12:01:00.000Z';
  }

  static gameAttempt(): SubmitScoreInput {
    return {
      playerId: UserId.of('player-1'),
      gameId: GameId.of('score-game'),
      score: Score.of(130),
      levelId: Optional.empty(),
    };
  }

  static levelAttempt(): SubmitScoreInput {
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
    input: SubmitScoreInput,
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

  static level(gameId = 'level-game') {
    return levelFrom(
      {
        schemaVersion: 1,
        id: 'demo-001',
        gameId,
        order: 1,
        name: { es: 'Nivel de ejemplo', en: 'Example level' },
        board: { topology: 'hex-axial', cells: [[0, 0]] },
      },
      { sectionKey: () => SectionKey.of('example') },
    );
  }
}
