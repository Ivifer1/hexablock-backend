import type { Level } from '../../../src/domain/level/level.js';
import { LevelMother } from './level.mother.js';

export class LevelOperationsMother {
  static firstFitLevel(): Level {
    return this.definition('fit-001', 'hexa-fit', 'First level');
  }
  static updatedFitLevel(): Level {
    return this.definition('fit-001', 'hexa-fit', 'Updated level');
  }
  static sortLevel(): Level {
    return this.definition('sort-001', 'hexa-sort', 'Sort level');
  }
  static definition(id: string, gameId: string, name: string): Level {
    if (gameId === 'hexa-sort') {
      const input = LevelMother.documentedSort();
      Object.assign(input, {
        id,
        gameId,
        order: 1,
        name: { es: name, en: name },
      });
      return LevelMother.sortCandidate(input, {
        goal: input.sort.goal.clearedStacks,
        pieceTypes: input.sort.colors,
        minimumHeight: input.sort.stackHeight.min,
        maximumHeight: input.sort.stackHeight.max,
        seed: input.sort.seed,
      });
    }
    const input = LevelMother.singleCellFit();
    Object.assign(input, {
      id,
      gameId,
      order: 1,
      name: { es: name, en: name },
    });
    return LevelMother.fitCandidate(input);
  }
}
