import { buildDefaultFitLevels } from '../../../src/infrastructure/bootstrap/default-fit-levels.js';
import { Level } from '../../../src/domain/level/level.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { LocalizedName } from '../../../src/domain/level/localized-name.js';

export class FitSeedMother {
  static levels(): readonly Level[] {
    return buildDefaultFitLevels();
  }
  static conflictingLevel(): Level {
    const first = this.levels()[0]!;
    return this.copy(first, LevelId.of('custom-fit'), first.name);
  }
  static olderLevel(): Level {
    return this.copy(
      this.levels()[0]!,
      LevelId.of('fit-001'),
      LocalizedName.of('Anterior', 'Previous'),
    );
  }
  static thirdOrderConflict(): Level {
    const third = this.levels()[2]!;
    return this.copy(third, LevelId.of('custom-fit'), third.name);
  }
  static unrelatedRecord() {
    return { _id: 'operator-record', nested: { value: 'unchanged' } };
  }
  private static copy(first: Level, id: LevelId, name: LocalizedName): Level {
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
