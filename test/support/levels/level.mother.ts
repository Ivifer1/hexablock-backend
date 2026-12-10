import {
  ColorId,
  HexaSortSection,
  Seed,
} from '../../../src/domain/level/sort/hexa-sort-section.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import {
  FitPiece,
  FitStarThreshold,
  HexaFitSection,
  PieceId,
} from '../../../src/domain/level/fit/hexa-fit-section.js';
import { Count } from '../../../src/domain/shared/count.js';
import { RawCoord } from '../../../src/domain/level/raw-coord.js';
import type { ILevelSection } from '../../../src/domain/level/level-section.js';
import { levelFrom } from './level-fixture.js';
import fitExample from '../../../docs/specs/levels/hexa-fit.example.json' with { type: 'json' };
import sortExample from '../../../docs/specs/levels/hexa-sort.example.json' with { type: 'json' };

export class LevelMother {
  static boardCells(
    scenario:
      | 'single'
      | 'connected'
      | 'diagonal'
      | 'line'
      | 'separated'
      | 'diagonally-separated'
      | 'separated-line'
      | 'empty'
      | 'repeated',
  ): number[][] {
    const examples = {
      single: [[0, 0]],
      connected: [
        [2, 0],
        [0, 0],
        [1, 0],
      ],
      diagonal: [
        [0, 0],
        [1, -1],
      ],
      line: [[2], [0], [1]],
      separated: [
        [0, 0],
        [2, 0],
      ],
      'diagonally-separated': [
        [0, 0],
        [1, 1],
      ],
      'separated-line': [[0], [2]],
      empty: [],
      repeated: [
        [0, 0],
        [0, 0],
      ],
    };
    return structuredClone(examples[scenario]);
  }

  static commonCandidate(
    input: ReturnType<typeof LevelMother.commonLevel>,
    section: ILevelSection,
  ) {
    return levelFrom(input, section);
  }

  static fitCandidate(input: ReturnType<typeof LevelMother.documentedFit>) {
    const pieces = input.fit.pieces.map((piece) =>
      FitPiece.of(
        PieceId.of(piece.id),
        piece.cells.map((cell) => RawCoord.of(cell)),
      ),
    );
    const stars = input.fit.stars.map((threshold) =>
      FitStarThreshold.of(
        Count.of(threshold.stars),
        Count.of(threshold.maxMoves),
        Count.of(threshold.maxSeconds),
      ),
    );
    return levelFrom(input, HexaFitSection.of(pieces, stars));
  }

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
  static sortPieceTypes(count: number): string[] {
    return Array.from(
      { length: count },
      (_, index) => `piece-type-${index + 1}`,
    );
  }

  static sortCandidate(
    input: ReturnType<typeof LevelMother.documentedSort>,
    settings: {
      goal: number;
      pieceTypes: readonly string[];
      minimumHeight: number;
      maximumHeight: number;
      seed?: number;
    },
  ) {
    return levelFrom(
      input,
      HexaSortSection.of(
        Count.of(settings.goal),
        settings.pieceTypes.map((type) => ColorId.of(type)),
        Count.of(settings.minimumHeight),
        Count.of(settings.maximumHeight),
        settings.seed === undefined
          ? Optional.empty<Seed>()
          : Optional.of(Seed.of(settings.seed)),
      ),
    );
  }

  static documentedSort() {
    return structuredClone(sortExample);
  }
  static starThreshold(stars: number, moves: number, seconds: number) {
    return { stars, maxMoves: moves, maxSeconds: seconds };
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
