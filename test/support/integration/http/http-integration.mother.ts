import { randomUUID } from 'node:crypto';
import fitLevel from '../../../../docs/specs/levels/hexa-fit.example.json' with { type: 'json' };
import sortLevel from '../../../../docs/specs/levels/hexa-sort.example.json' with { type: 'json' };
import type { LevelDocument } from '../../../../src/adapters/persistence/mongo/level.schema.js';

export type ScoreProgress = {
  bestScore: number;
  levels: Record<string, never>;
};
export type LevelProgress = {
  bestScore: null;
  levels: Record<
    string,
    { completed: boolean; stars: number; bestScore: number }
  >;
};

export class HttpIntegrationMother {
  static playerName(prefix = 'http_player'): string {
    return `${prefix.slice(0, 7)}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
  }

  static scoreProgress(bestScore = 120): ScoreProgress {
    return { bestScore, levels: {} };
  }

  static gameScoreAttempt() {
    return { gameId: 'hexa-lines', score: 180 };
  }

  static newFitLevel() {
    return {
      schemaVersion: 1,
      id: 'fit-004',
      gameId: 'hexa-fit',
      order: 4,
      name: { es: 'Prueba', en: 'Test' },
      board: {
        topology: 'hex-axial',
        cells: [
          [0, 0],
          [1, 0],
          [0, 1],
          [-1, 1],
          [-1, 0],
          [0, -1],
          [1, -1],
        ],
      },
      fit: {
        pieces: [
          {
            id: 'p1',
            cells: [
              [0, 0],
              [1, 0],
              [0, 1],
            ],
          },
        ],
        stars: [{ stars: 3, maxMoves: 3, maxSeconds: 30 }],
      },
    };
  }

  static levelProgress(
    levelId: string,
    stars = 2,
    bestScore = 90,
  ): LevelProgress {
    return {
      bestScore: null,
      levels: { [levelId]: { completed: true, stars, bestScore } },
    };
  }

  static publicFitLevel() {
    return fitLevel;
  }

  static levelDocuments(): LevelDocument[] {
    const { id: fitId, fit, ...fitCommon } = fitLevel;
    const { id: sortId, sort, ...sortCommon } = sortLevel;
    return [
      { _id: fitId, ...fitCommon, section: { key: 'fit', payload: fit } },
      { _id: sortId, ...sortCommon, section: { key: 'sort', payload: sort } },
    ];
  }
}
