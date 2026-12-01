import { describe, expect, it } from 'vitest';
import { GameId } from '../../../src/domain/game/game-id.js';
import { GameProgress } from '../../../src/domain/progress/progress.js';
import { UserId } from '../../../src/domain/user/user-id.js';

const USER = UserId.of('user-1');
const LINES = GameId.of('hexa-lines');
const FIT = GameId.of('hexa-fit');
const T1 = new Date('2026-12-01T10:00:00.000Z');
const T2 = new Date('2026-12-01T11:00:00.000Z');

describe('GameProgress (domain)', () => {
  it('should_keep_higher_bestScore_on_monotonic_merge_for_endless_variants', () => {
    const initial = GameProgress.empty(USER, LINES, T1).merge(
      { bestScore: 420, levels: {} },
      T1,
    );

    const regressed = initial.merge({ bestScore: 150, levels: {} }, T2);
    const improved = regressed.merge({ bestScore: 980, levels: {} }, T2);

    expect(regressed.bestScore).toBe(420);
    expect(improved.bestScore).toBe(980);
    expect(improved.levels).toEqual({});
  });

  it('should_merge_levels_monotonically_and_preserve_omitted_levels', () => {
    const initial = GameProgress.empty(USER, FIT, T1).merge(
      {
        bestScore: null,
        levels: {
          'fit-001': { completed: true, stars: 2, bestScore: 300 },
          'fit-002': { completed: false, stars: 0, bestScore: 50 },
        },
      },
      T1,
    );

    const merged = initial.merge(
      {
        bestScore: null,
        levels: {
          'fit-001': { completed: false, stars: 3, bestScore: 250 },
        },
      },
      T2,
    );

    expect(merged.levels['fit-001']).toEqual({
      completed: true,
      stars: 3,
      bestScore: 300,
    });
    expect(merged.levels['fit-002']).toEqual({
      completed: false,
      stars: 0,
      bestScore: 50,
    });
  });

  it('should_reject_negative_scores_and_out_of_range_stars', () => {
    const empty = GameProgress.empty(USER, LINES, T1);

    expect(() => empty.merge({ bestScore: -1, levels: {} }, T2)).toThrow();
    expect(() =>
      empty.merge(
        {
          bestScore: null,
          levels: { 'fit-001': { completed: true, stars: 4, bestScore: 10 } },
        },
        T2,
      ),
    ).toThrow();
  });
});
