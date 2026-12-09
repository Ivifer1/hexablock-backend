import { Progress } from '../../../src/domain/progress/progress.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { ProgressMother, progressValues } from './progress-mother.js';

export class ProgressTestAPI {
  private current = ProgressMother.emptyLevels();
  private incoming = ProgressMother.emptyLevels();
  private result?: Progress;
  private failure?: string;
  private original?: Progress;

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

  whenProgressIsMerged(reverse = false, replay = false): this {
    return this.observe(() => {
      const left = ProgressMother.saved(this.current);
      const right = ProgressMother.saved(this.incoming);
      this.original = left;
      const merged = reverse ? right.mergedWith(left) : left.mergedWith(right);
      return replay ? merged.mergedWith(right) : merged;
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
