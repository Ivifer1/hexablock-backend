import { GameId } from '../../../src/domain/game/game-id.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { LevelProgress } from '../../../src/domain/progress/level-progress.js';
import { Progress } from '../../../src/domain/progress/progress.js';
import { Count } from '../../../src/domain/shared/count.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import type { ProgressInput } from '../../../src/application/ports/progress-repository.js';
import type { ProgressView } from '../../../src/application/progress/progress-view.js';
import { LevelMother } from '../levels/level.mother.js';

export interface LevelProgressExample {
  id: string;
  completed: boolean;
  stars: number;
  score: number;
}

export interface ProgressExample {
  player: string;
  game: string;
  bestScore: number | null;
  levels: LevelProgressExample[];
  updatedAt: string;
}

export class ProgressMother {
  static emptyLevels(): ProgressExample {
    return {
      player: 'player-1',
      game: 'hexa-fit',
      bestScore: null,
      levels: [],
      updatedAt: '2026-11-25T00:00:00.000Z',
    };
  }

  static score(bestScore = 0): ProgressExample {
    return { ...this.emptyLevels(), game: 'hexa-lines', bestScore };
  }

  static savedScoreExample(score: number, time: string): ProgressExample {
    return { ...this.score(score), updatedAt: time };
  }

  static savedFitExample(example: {
    completed: boolean;
    stars: number;
    score: number;
    time: string;
  }): ProgressExample {
    return {
      ...this.emptyLevels(),
      levels: [
        this.sharedLevel(example.completed, example.stars, example.score),
      ],
      updatedAt: example.time,
    };
  }

  static sharedLevel(
    completed: boolean,
    stars: number,
    score: number,
  ): LevelProgressExample {
    return { id: 'fit-001', completed, stars, score };
  }

  static firstDeviceOnlyLevel(
    completed: boolean,
    stars: number,
    score: number,
  ): LevelProgressExample {
    return { id: 'fit-002', completed, stars, score };
  }

  static secondDeviceOnlyLevel(
    completed: boolean,
    stars: number,
    score: number,
  ): LevelProgressExample {
    return { id: 'fit-003', completed, stars, score };
  }

  static firstDevice(): ProgressExample {
    return {
      ...this.emptyLevels(),
      levels: [
        { id: 'fit-001', completed: true, stars: 1, score: 120 },
        { id: 'fit-002', completed: false, stars: 0, score: 30 },
      ],
    };
  }

  static secondDevice(): ProgressExample {
    return {
      ...this.emptyLevels(),
      levels: [
        { id: 'fit-001', completed: false, stars: 3, score: 80 },
        { id: 'fit-003', completed: true, stars: 2, score: 40 },
      ],
    };
  }

  static levelAttempt(): ProgressExample {
    return {
      ...this.emptyLevels(),
      levels: [{ id: 'fit-001', completed: true, stars: 2, score: 90 }],
    };
  }

  static fitProgressAttempt(
    example: Omit<LevelProgressExample, 'id'>,
  ): ProgressExample {
    return {
      ...this.emptyLevels(),
      levels: [
        this.sharedLevel(example.completed, example.stars, example.score),
      ],
    };
  }

  static sortProgressAttempt(
    example: Omit<LevelProgressExample, 'id'>,
  ): ProgressExample {
    return {
      ...this.emptyLevels(),
      game: 'hexa-sort',
      levels: [{ id: 'sort-001', ...example }],
    };
  }

  static availableLevel(id: string, gameId: string) {
    if (gameId === 'hexa-fit') {
      const input = LevelMother.singleCellFit();
      input.id = id;
      return LevelMother.fitCandidate(input);
    }
    if (gameId === 'hexa-sort') {
      const input = LevelMother.documentedSort();
      input.id = id;
      return LevelMother.sortCandidate(input, {
        goal: input.sort.goal.clearedStacks,
        pieceTypes: input.sort.colors,
        minimumHeight: input.sort.stackHeight.min,
        maximumHeight: input.sort.stackHeight.max,
        seed: input.sort.seed,
      });
    }
    throw new Error('No available-level example for the requested game');
  }

  static input(example: ProgressExample): ProgressInput {
    return {
      userId: UserId.of(example.player),
      gameId: GameId.of(example.game),
      bestScore:
        example.bestScore === null
          ? Optional.empty()
          : Optional.of(Count.of(example.bestScore)),
      levels: example.levels.map((level) =>
        LevelProgress.of(
          LevelId.of(level.id),
          level.completed,
          Count.of(level.stars),
          Count.of(level.score),
        ),
      ),
    };
  }

  static saved(example: ProgressExample): Progress {
    return Progress.fromValues(
      this.input(example),
      new Date(example.updatedAt),
    );
  }
}

export function progressValues(progress: Progress | ProgressView) {
  return {
    gameId: progress.gameId.toString(),
    bestScore: progress.bestScore.isPresent()
      ? progress.bestScore.get().toNumber()
      : null,
    levels: progress.levels.map((level) => ({
      id: level.levelId.toString(),
      completed: level.completed,
      stars: level.stars.toNumber(),
      score: level.bestScore.toNumber(),
    })),
    updatedAt:
      progress.updatedAt instanceof Date
        ? progress.updatedAt.toISOString()
        : progress.updatedAt.isPresent()
          ? progress.updatedAt.get().toISOString()
          : null,
  };
}
