import { GameId } from '../../../../src/domain/game/game-id.js';
import {
  FitPiece,
  FitStarThreshold,
  HexaFitSection,
  PieceId,
} from '../../../../src/domain/level/fit/hexa-fit-section.js';
import { Level } from '../../../../src/domain/level/level.js';
import { LevelId } from '../../../../src/domain/level/level-id.js';
import { RawCoord } from '../../../../src/domain/level/raw-coord.js';
import { Score } from '../../../../src/domain/score/score.js';
import { Optional } from '../../../../src/domain/shared/optional.js';
import { Count } from '../../../../src/domain/shared/count.js';
import { UserId } from '../../../../src/domain/user/user-id.js';
import type { SubmitScoreInput } from '../../../../src/application/use-cases/submit-score.use-case.js';
import type { ProgressInput } from '../../../../src/application/ports/progress-repository.js';
import { LeaderboardMother } from '../../leaderboard/leaderboard.mother.js';
import { ProgressMother } from '../../progress/progress.mother.js';
import { ScoreMother } from '../../scores/score.mother.js';
import { LevelMother } from '../../levels/level.mother.js';
import { levelFrom } from '../../levels/level-fixture.js';

export class IntegrationPersistenceMother {
  static scoreAttempt(
    score: number,
    playerId = 'player-1',
    gameId = 'hexa-lines',
    levelId: string | null = null,
  ): SubmitScoreInput {
    const example = ScoreMother.gameAttempt();
    return {
      ...example,
      playerId: UserId.of(playerId),
      gameId: GameId.of(gameId),
      score: Score.of(score),
      levelId:
        levelId === null ? Optional.empty() : Optional.of(LevelId.of(levelId)),
    };
  }

  static progressScore(
    score: number,
    player = 'player-1',
    game = 'hexa-lines',
  ): ProgressInput {
    return ProgressMother.input({
      ...ProgressMother.score(score),
      player,
      game,
    });
  }

  static fitLevel(id: string, order: number, name: string): Level {
    const source = LevelMother.singleCellFit();
    return levelFrom(
      { ...source, id, order, name: { es: name, en: name } },
      HexaFitSection.of(
        source.fit.pieces.map((piece) =>
          FitPiece.of(
            PieceId.of(piece.id),
            piece.cells.map((cell) => RawCoord.of(cell)),
          ),
        ),
        source.fit.stars.map((star) =>
          FitStarThreshold.of(
            Count.of(star.stars),
            Count.of(star.maxMoves),
            Count.of(star.maxSeconds),
          ),
        ),
      ),
    );
  }

  static sortLevel(id: string, order: number, name: string): Level {
    const source = LevelMother.documentedSort();
    return LevelMother.sortCandidate(
      { ...source, id, order, name: { es: name, en: name } },
      {
        goal: source.sort.goal.clearedStacks,
        pieceTypes: source.sort.colors,
        minimumHeight: source.sort.stackHeight.min,
        maximumHeight: source.sort.stackHeight.max,
        seed: source.sort.seed,
      },
    );
  }

  static gameRankingCandidates() {
    return LeaderboardMother.exactTie();
  }
}
