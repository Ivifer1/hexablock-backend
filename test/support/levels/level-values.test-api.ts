import { GameId } from '../../../src/domain/game/game-id.js';
import { Count } from '../../../src/domain/shared/count.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { LevelNumber } from '../../../src/domain/level/level-number.js';
import { LocalizedName } from '../../../src/domain/level/localized-name.js';
import { SchemaVersion } from '../../../src/domain/level/schema-version.js';
import { SectionKey } from '../../../src/domain/level/section-key.js';
import { TopologyId } from '../../../src/domain/level/topology-id.js';
import {
  LevelValuesMother,
  type ValueKind,
  type RawValue,
} from './level.mother.js';
import { observeLevelAction, type LevelOutcome } from './level-observation.js';

export class LevelValuesTestAPI {
  private kind: ValueKind = 'level id';
  private values: readonly [RawValue, RawValue] = LevelValuesMother.comparison(
    'level id',
    true,
  );
  private outcome: LevelOutcome = { accepted: false };
  private equal = false;

  givenMatchingValues(kind: ValueKind): this {
    this.kind = kind;
    this.values = LevelValuesMother.comparison(kind, true);
    return this;
  }
  givenDifferentValues(kind: ValueKind): this {
    this.kind = kind;
    this.values = LevelValuesMother.comparison(kind, false);
    return this;
  }
  givenRawValue(kind: ValueKind, value: RawValue): this {
    this.kind = kind;
    this.values = [value, value];
    return this;
  }
  givenNames(
    left: readonly [string, string],
    right: readonly [string, string],
  ): this {
    this.kind = 'name';
    this.values = [left, right];
    return this;
  }
  whenValuesAreCompared(): this {
    this.outcome = observeLevelAction(() => {
      this.equal = this.compare();
    });
    return this;
  }
  whenValueIsBuilt(): this {
    return this.whenValuesAreCompared();
  }
  valuesAreEqual(): boolean {
    return this.equal;
  }
  observedOutcome(): LevelOutcome {
    return { ...this.outcome };
  }
  private compare(): boolean {
    const [left, right] = this.values;
    switch (this.kind) {
      case 'schema version':
        return SchemaVersion.of(left as number).equals(
          SchemaVersion.of(right as number),
        );
      case 'level id':
        return LevelId.of(left as string).equals(LevelId.of(right as string));
      case 'game id':
        return GameId.of(left as string).equals(GameId.of(right as string));
      case 'order':
        return LevelNumber.of(left as number).equals(
          LevelNumber.of(right as number),
        );
      case 'count':
        return Count.of(left as number).equals(Count.of(right as number));
      case 'topology id':
        return TopologyId.of(left as string).equals(
          TopologyId.of(right as string),
        );
      case 'section key':
        return SectionKey.of(left as string).equals(
          SectionKey.of(right as string),
        );
      case 'name': {
        const a = left as readonly [string, string];
        const b = right as readonly [string, string];
        return LocalizedName.of(...a).equals(LocalizedName.of(...b));
      }
    }
  }
}
