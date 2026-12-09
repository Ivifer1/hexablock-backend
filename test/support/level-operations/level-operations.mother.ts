import type { Level } from '../../../src/domain/level/level.js';
import { SectionKey } from '../../../src/domain/level/section-key.js';
import { levelFrom } from '../../domain/level/level-fixture.js';

export class LevelOperationsMother {
  static firstFitLevel(): Level {
    return LevelOperationsMother.level('fit-001', 'hexa-fit', 'First level');
  }

  static updatedFitLevel(): Level {
    return LevelOperationsMother.level('fit-001', 'hexa-fit', 'Updated level');
  }

  static sortLevel(): Level {
    return LevelOperationsMother.level('sort-001', 'hexa-sort', 'Sort level');
  }

  private static level(id: string, gameId: string, name: string): Level {
    return levelFrom(
      {
        schemaVersion: 1,
        id,
        gameId,
        order: 1,
        name: { es: name, en: name },
        board: { topology: 'hex-axial', cells: [[0, 0]] },
      },
      // These use cases handle metadata, not variant-section interpretation.
      { sectionKey: () => SectionKey.of('example') },
    );
  }
}
