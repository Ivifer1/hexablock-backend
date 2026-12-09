import { LevelNumber } from '../../../src/domain/level/level-number.js';
import { LevelMother } from './level.mother.js';
import { observeLevelAction, type LevelOutcome } from './level-observation.js';

export class LevelOrderTestAPI {
  private readonly input = LevelMother.commonLevel();
  private outcome: LevelOutcome = { accepted: false };

  givenOrder(order: number): this {
    this.input.order = order;
    return this;
  }

  whenValueIsBuilt(): this {
    this.outcome = observeLevelAction(() => LevelNumber.of(this.input.order));
    return this;
  }

  observedOutcome(): LevelOutcome {
    return { ...this.outcome };
  }
}
