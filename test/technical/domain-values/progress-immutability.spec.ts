import { Progress } from '../../../src/domain/progress/progress.js';
import {
  ProgressMother,
  progressValues,
} from '../../support/progress/progress.mother.js';

describe('Progress defensive immutability (technical contract)', () => {
  it('should_preserve_saved_values_when_source_and_exposed_values_are_mutated', () => {
    // Arrange
    const example = ProgressMother.levelAttempt();
    const input = ProgressMother.input(example);
    const levels = [...input.levels];
    const date = new Date(example.updatedAt);
    const saved = Progress.forLevels(input.userId, input.gameId, levels, date);

    // Act
    levels.push(...ProgressMother.input(ProgressMother.secondDevice()).levels);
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

    // Assert
    expect(progressValues(saved)).toEqual({
      gameId: 'hexa-fit',
      bestScore: null,
      levels: [{ id: 'fit-001', completed: true, stars: 2, score: 90 }],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
  });
});
