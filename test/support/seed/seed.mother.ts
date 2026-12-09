import { buildDefaultSortLevels } from '../../../src/infrastructure/bootstrap/default-sort-levels.js';
import { Level } from '../../../src/domain/level/level.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { LocalizedName } from '../../../src/domain/level/localized-name.js';

export class SeedMother {
  static levels(): readonly Level[] {
    return buildDefaultSortLevels();
  }
  static conflictingLevel(): Level {
    const first = this.levels()[0]!;
    return this.copyFirst(LevelId.of('custom-sort'), first.name);
  }
  static olderLevel(): Level {
    return this.copyFirst(
      LevelId.of('sort-001'),
      LocalizedName.of('Anterior', 'Previous'),
    );
  }
  private static copyFirst(id: LevelId, name: LocalizedName): Level {
    const first = this.levels()[0]!;
    return Level.create({
      id,
      name,
      schemaVersion: first.schemaVersion,
      gameId: first.gameId,
      order: first.order,
      board: first.board,
      section: first.section,
    });
  }
  static unsuitableIndex(
    kind: 'nonunique' | 'sparse' | 'partial' | 'collated',
  ) {
    const examples = {
      nonunique: { unique: false },
      sparse: { unique: true, sparse: true },
      partial: { unique: true, partialFilterExpression: { order: { $gt: 0 } } },
      collated: { unique: true, collation: { locale: 'en' } },
    };
    return examples[kind];
  }
  static environment(uri: string): Readonly<Record<string, string>> {
    return { MONGODB_URI: uri };
  }
}
