import fitExample from '../../../docs/specs/levels/hexa-fit.example.json' with { type: 'json' };
import sortExample from '../../../docs/specs/levels/hexa-sort.example.json' with { type: 'json' };

export class LevelMother {
  static commonLevel() {
    return {
      schemaVersion: 1,
      id: 'fake-001',
      gameId: 'fake-game',
      order: 1,
      name: { es: 'Nivel de prueba', en: 'Test level' },
      board: { topology: 'hex-axial', cells: [[0, 0]] },
    };
  }

  static documentedFit() {
    return structuredClone(fitExample);
  }
  static documentedSort() {
    return structuredClone(sortExample);
  }
  static singleCellFit() {
    const level = this.documentedFit();
    level.board.cells = [[0, 0]];
    level.fit.pieces = [{ id: 'p1', cells: [[0, 0]] }];
    level.fit.stars = [];
    return level;
  }
  static twoCellFit() {
    const level = this.singleCellFit();
    level.board.cells = [
      [0, 0],
      [1, 0],
    ];
    level.fit.pieces = [
      {
        id: 'p1',
        cells: [
          [0, 0],
          [1, 0],
        ],
      },
    ];
    return level;
  }
}

export type ValueKind =
  | 'schema version'
  | 'level id'
  | 'game id'
  | 'order'
  | 'count'
  | 'topology id'
  | 'section key'
  | 'name';
export type RawValue = number | string | readonly [string, string];

export class LevelValuesMother {
  static comparison(
    kind: ValueKind,
    equal: boolean,
  ): readonly [RawValue, RawValue] {
    switch (kind) {
      case 'schema version':
        return [1, 1];
      case 'level id':
        return ['fit-003', equal ? 'fit-003' : 'other'];
      case 'game id':
        return ['hexa-fit', equal ? 'hexa-fit' : 'other'];
      case 'order':
        return [1, equal ? 1 : 2];
      case 'count':
        return [0, equal ? 0 : 1];
      case 'topology id':
        return ['hex-axial', equal ? 'hex-axial' : 'other'];
      case 'section key':
        return ['fit', equal ? 'fit' : 'other'];
      case 'name':
        return [
          ['Nombre', 'Name'],
          [equal ? 'Nombre' : 'Otro', 'Name'],
        ];
    }
  }
  static coordinate() {
    return [-2, 1, 0];
  }
  static board() {
    return [[0, 0]];
  }
}
