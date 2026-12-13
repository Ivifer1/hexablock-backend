import { GameCatalog } from '../../../src/application/game-catalog.js';
import { BestScoreProgressModel } from '../../../src/application/progress/progress-model.js';
import type { IRankingScopePolicy } from '../../../src/application/ranking/ranking-scope-policy.js';
import { GetLeaderboardUseCase } from '../../../src/application/use-cases/get-leaderboard.use-case.js';
import { QueryLeaderboardUseCase } from '../../../src/application/use-cases/query-leaderboard.use-case.js';
import { SubmitScoreUseCase } from '../../../src/application/use-cases/submit-score.use-case.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import type { Level } from '../../../src/domain/level/level.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { AchievedAt } from '../../../src/domain/score/achieved-at.js';
import { PersonalBest } from '../../../src/domain/score/personal-best.js';
import { RankingScope } from '../../../src/domain/score/ranking-scope.js';
import { Score } from '../../../src/domain/score/score.js';
import { Count } from '../../../src/domain/shared/count.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { UserId } from '../../../src/domain/user/user-id.js';

describe('IRankingScopePolicy polymorphic dispatch', () => {
  it('should_delegate_scope_resolution_to_custom_policy_when_registered_in_catalog', async () => {
    // Arrange
    const customLevelId = LevelId.of('season-2026-q4');
    const seasonalPolicy: IRankingScopePolicy = {
      resolve: (gameId) =>
        Promise.resolve(RankingScope.forLevel(gameId, customLevelId)),
    };
    const catalog = new GameCatalog([
      {
        game: GameId.of('hexa-seasonal'),
        model: new BestScoreProgressModel(),
        ranking: seasonalPolicy,
      },
    ]);
    const emptyLevels = {
      findById: () => Promise.resolve(Optional.empty<Level>()),
    };
    const capturedScopes: RankingScope[] = [];
    const submitUseCase = new SubmitScoreUseCase(catalog, emptyLevels, {
      retain: (attempt) => {
        capturedScopes.push(attempt.scope);
        return Promise.resolve({
          record: PersonalBest.record(
            attempt.playerId,
            attempt.scope,
            attempt.score,
            AchievedAt.of(new Date('2026-12-01T00:00:00.000Z')),
          ),
          personalBest: true,
        });
      },
    });
    const queryUseCase = new QueryLeaderboardUseCase(
      catalog,
      emptyLevels,
      new GetLeaderboardUseCase({
        read: (scope) => {
          capturedScopes.push(scope);
          return Promise.resolve([]);
        },
      }),
    );

    // Act
    await submitUseCase.execute({
      playerId: UserId.of('player-1'),
      gameId: GameId.of('hexa-seasonal'),
      score: Score.of(500),
      levelId: Optional.empty(),
    });
    const leaderboard = await queryUseCase.execute({
      gameId: GameId.of('hexa-seasonal'),
      levelId: Optional.empty(),
      limit: Count.of(10),
    });

    // Assert
    expect(capturedScopes).toHaveLength(2);
    expect(capturedScopes[0].gameId.toString()).toBe('hexa-seasonal');
    expect(capturedScopes[0].levelId.get().toString()).toBe('season-2026-q4');
    expect(leaderboard.scope.levelId.get().toString()).toBe('season-2026-q4');
  });
});
