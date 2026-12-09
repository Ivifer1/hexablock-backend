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

export class LevelValuesMother {
  static coordinate() {
    return [-2, 1, 0];
  }
  static board() {
    return [[0, 0]];
  }
}
