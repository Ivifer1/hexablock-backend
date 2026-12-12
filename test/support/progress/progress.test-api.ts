import { expect } from 'vitest';
import { Progress } from '../../../src/domain/progress/progress.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { ProgressMother, progressValues } from './progress.mother.js';

export class ProgressTestAPI {
  private current = ProgressMother.emptyLevels();
  private incoming = ProgressMother.emptyLevels();
  private result?: Progress;
  private failure?: string;
  private original?: Progress;
  private reverseOrder = false;
  private replayIncoming = false;
  private originalValues?: ReturnType<typeof progressValues>;
  private incomingOriginal?: Progress;
  private incomingValues?: ReturnType<typeof progressValues>;

  givenFirstDeviceScore(score: number): this {
    this.current = ProgressMother.score(score);
    return this;
  }

  givenSecondDeviceScore(score: number): this {
    this.incoming = ProgressMother.score(score);
    return this;
  }

  givenFirstDeviceSharedLevel(
    completed: boolean,
    stars: number,
    score: number,
  ): this {
    this.current.levels.push(
      ProgressMother.sharedLevel(completed, stars, score),
    );
    return this;
  }

  givenSecondDeviceSharedLevel(
    completed: boolean,
    stars: number,
    score: number,
  ): this {
    this.incoming.levels.push(
      ProgressMother.sharedLevel(completed, stars, score),
    );
    return this;
  }

  givenFirstDeviceOnlyLevel(
    completed: boolean,
    stars: number,
    score: number,
  ): this {
    this.current.levels.push(
      ProgressMother.firstDeviceOnlyLevel(completed, stars, score),
    );
    return this;
  }

  givenSecondDeviceOnlyLevel(
    completed: boolean,
    stars: number,
    score: number,
  ): this {
    this.incoming.levels.push(
      ProgressMother.secondDeviceOnlyLevel(completed, stars, score),
    );
    return this;
  }

  givenDevicesAreSynchronizedInReverseOrder(): this {
    this.reverseOrder = true;
    return this;
  }

  givenSecondDeviceProgressIsSentAgain(): this {
    this.replayIncoming = true;
    return this;
  }

  givenDevicesBelongToDifferentPlayers(): this {
    return this.givenIncompatibleProgress('player');
  }

  givenDevicesHaveDifferentGames(): this {
    return this.givenIncompatibleProgress('game');
  }

  givenDevicesUseDifferentProgressModels(): this {
    return this.givenIncompatibleProgress('model');
  }

  givenEmptyLevelProgress(): this {
    this.current = ProgressMother.emptyLevels();
    return this;
  }

  givenScoreProgress(): this {
    this.current = ProgressMother.score();
    return this;
  }

  givenTwoDevicesWithIndependentImprovements(): this {
    this.current = ProgressMother.firstDevice();
    this.incoming = ProgressMother.secondDevice();
    return this;
  }

  givenScoresFromTwoDevices(): this {
    this.current = ProgressMother.score(80);
    this.incoming = ProgressMother.score(120);
    return this;
  }

  givenTooManyStars(): this {
    this.current = ProgressMother.levelAttempt();
    this.current.levels[0]!.stars = 4;
    return this;
  }

  givenRepeatedLevel(): this {
    this.current = ProgressMother.levelAttempt();
    this.current.levels.push({ ...this.current.levels[0]!, stars: 3 });
    return this;
  }

  givenIncompatibleProgress(reason: 'player' | 'game' | 'model'): this {
    this.current = ProgressMother.emptyLevels();
    this.incoming = ProgressMother.emptyLevels();
    if (reason === 'player') this.incoming.player = 'another-user';
    if (reason === 'game') this.incoming.game = 'hexa-sort';
    if (reason === 'model') this.incoming.bestScore = 0;
    return this;
  }

  whenProgressIsCreated(): this {
    return this.observe(() => ProgressMother.saved(this.current));
  }

  whenProgressIsMerged(): this {
    return this.observe(() => {
      const left = ProgressMother.saved(this.current);
      const right = ProgressMother.saved(this.incoming);
      this.original = left;
      this.incomingOriginal = right;
      this.originalValues = progressValues(left);
      this.incomingValues = progressValues(right);
      const merged = this.reverseOrder
        ? right.mergedWith(left)
        : left.mergedWith(right);
      return this.replayIncoming ? merged.mergedWith(right) : merged;
    });
  }

  whenSourceAndExposedValuesAreChanged(): this {
    return this.observe(() => {
      const example = ProgressMother.levelAttempt();
      const input = ProgressMother.input(example);
      const levels = [...input.levels];
      const date = new Date(example.updatedAt);
      const saved = Progress.forLevels(
        input.userId,
        input.gameId,
        levels,
        date,
      );
      levels.push(
        ...ProgressMother.input(ProgressMother.secondDevice()).levels,
      );
      date.setUTCFullYear(2000);
      saved.updatedAt.setUTCFullYear(2001);
      try {
        Reflect.set(
          saved.levels,
          '0',
          ProgressMother.input(ProgressMother.secondDevice()).levels[0],
        );
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
      }
      return saved;
    });
  }

  thenBestScoreShouldBe(expected: number): this {
    expect(this.retainedProgress().bestScore).toBe(expected);
    return this;
  }

  thenSharedLevelShouldBe(
    completed: boolean,
    stars: number,
    score: number,
  ): this {
    expect(this.retainedProgress().levels).toContainEqual(
      ProgressMother.sharedLevel(completed, stars, score),
    );
    return this;
  }

  thenFirstDeviceOnlyLevelShouldBe(
    completed: boolean,
    stars: number,
    score: number,
  ): this {
    expect(this.retainedProgress().levels).toContainEqual(
      ProgressMother.firstDeviceOnlyLevel(completed, stars, score),
    );
    return this;
  }

  thenSecondDeviceOnlyLevelShouldBe(
    completed: boolean,
    stars: number,
    score: number,
  ): this {
    expect(this.retainedProgress().levels).toContainEqual(
      ProgressMother.secondDeviceOnlyLevel(completed, stars, score),
    );
    return this;
  }

  thenLevelCountShouldBe(expected: number): this {
    expect(this.retainedProgress().levels).toHaveLength(expected);
    return this;
  }

  thenDeviceProgressShouldRemainUnchanged(): this {
    if (!this.original || !this.incomingOriginal)
      throw new Error('Devices not prepared');
    expect(progressValues(this.original)).toEqual(this.originalValues);
    expect(progressValues(this.incomingOriginal)).toEqual(this.incomingValues);
    return this;
  }

  thenCombinationShouldBeRejected(): this {
    expect(this.failure).toBe('INVALID_PROGRESS');
    expect(this.result).toBeUndefined();
    return this.thenDeviceProgressShouldRemainUnchanged();
  }

  thenProgressShouldBeRejected(): this {
    expect(this.failure).toBe('INVALID_PROGRESS');
    expect(this.result).toBeUndefined();
    return this;
  }

  thenInitialScoreProgressShouldBe(expected: number): this {
    expect(this.retainedProgress()).toEqual({
      gameId: 'hexa-lines',
      bestScore: expected,
      levels: [],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
    return this;
  }

  thenInitialLevelProgressShouldBeEmpty(): this {
    expect(this.retainedProgress()).toEqual({
      gameId: 'hexa-fit',
      bestScore: null,
      levels: [],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
    return this;
  }

  thenSavedValuesShouldRemainUnchanged(): this {
    expect(this.retainedProgress()).toEqual({
      gameId: 'hexa-fit',
      bestScore: null,
      levels: [{ id: 'fit-001', completed: true, stars: 2, score: 90 }],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
    return this;
  }

  retainedProgress() {
    if (!this.result) throw new Error('No progress result');
    return progressValues(this.result);
  }

  originalProgress() {
    if (!this.original) throw new Error('No original progress');
    return progressValues(this.original);
  }

  errorCode(): string | undefined {
    return this.failure;
  }

  private observe(action: () => Progress): this {
    this.result = undefined;
    this.failure = undefined;
    try {
      this.result = action();
    } catch (error) {
      if (!(error instanceof DomainError)) throw error;
      this.failure = error.code;
    }
    return this;
  }
}
