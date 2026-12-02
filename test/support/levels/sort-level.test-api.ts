import {
  ColorId,
  HexaSortSection,
  Seed,
} from '../../../src/domain/level/sort/hexa-sort-section.js';
import { Count } from '../../../src/domain/shared/count.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { SectionKey } from '../../../src/domain/level/section-key.js';
import { levelFrom, sparse } from '../../domain/level/level-fixture.js';
import { LevelMother } from './level.mother.js';
import { realLevelValidator } from './level-validation.test-api.js';
import { observeLevelAction, type LevelOutcome } from './level-observation.js';

export class SortLevelTestAPI {
  private input = LevelMother.documentedSort();
  private goal = 1;
  private colors = ['tone-1', 'tone-2'];
  private minHeight = 1;
  private maxHeight = 9;
  private seed?: number;
  private forged = false;
  private sparseColors = false;
  private outcome: LevelOutcome = { accepted: false };

  givenDocumentedLevel(): this {
    const section = this.input.sort;
    this.goal = section.goal.clearedStacks;
    this.colors = [...section.colors];
    this.minHeight = section.stackHeight.min;
    this.maxHeight = section.stackHeight.max;
    this.seed = section.seed;
    return this;
  }
  givenGoal(value: number): this {
    this.goal = value;
    return this;
  }
  givenColors(colors: readonly string[]): this {
    this.colors = [...colors];
    return this;
  }
  givenHeights(min: number, max: number): this {
    this.minHeight = min;
    this.maxHeight = max;
    return this;
  }
  givenSeed(seed?: number): this {
    this.seed = seed;
    return this;
  }
  givenOnlyMatchingSectionKey(): this {
    this.forged = true;
    return this;
  }
  givenSparseColors(): this {
    this.sparseColors = true;
    return this;
  }
  whenLevelIsValidated(): this {
    this.outcome = observeLevelAction(() => {
      const section = this.forged
        ? { sectionKey: () => SectionKey.of('sort') }
        : HexaSortSection.of(
            Count.of(this.goal),
            this.sparseColors
              ? sparse<ColorId>(2)
              : this.colors.map((c) => ColorId.of(c)),
            Count.of(this.minHeight),
            Count.of(this.maxHeight),
            this.seed === undefined
              ? Optional.empty<Seed>()
              : Optional.of(Seed.of(this.seed)),
          );
      realLevelValidator().validate(levelFrom(this.input, section));
    });
    return this;
  }
  observedOutcome(): LevelOutcome {
    return { ...this.outcome };
  }
}
