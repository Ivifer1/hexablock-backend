import { GameId } from '../../domain/game/game-id.js';
import { BoardDefinition } from '../../domain/level/board-definition.js';
import {
  FitPiece,
  FitStarThreshold,
  HexaFitSection,
  PieceId,
} from '../../domain/level/fit/hexa-fit-section.js';
import { LevelId } from '../../domain/level/level-id.js';
import { LevelNumber } from '../../domain/level/level-number.js';
import { Level } from '../../domain/level/level.js';
import { LocalizedName } from '../../domain/level/localized-name.js';
import { RawCoord } from '../../domain/level/raw-coord.js';
import { SchemaVersion } from '../../domain/level/schema-version.js';
import { TopologyId } from '../../domain/level/topology-id.js';
import { Count } from '../../domain/shared/count.js';

interface PartitionPiece {
  readonly id: string;
  readonly cells: readonly (readonly [number, number])[];
  readonly trayRotationOffset: number;
}

interface FitLevelPartitionSpec {
  readonly order: number;
  readonly es: string;
  readonly en: string;
  readonly pieces: readonly PartitionPiece[];
  readonly stars: readonly {
    readonly stars: 2 | 3;
    readonly maxMoves: number;
    readonly maxSeconds: number;
  }[];
}

function rotateAxial(
  q: number,
  r: number,
  steps: number,
): readonly [number, number] {
  const normalized = ((steps % 6) + 6) % 6;
  let cq = q;
  let cr = r;
  for (let i = 0; i < normalized; i += 1) {
    const nextQ = cq + cr;
    const nextR = -cq;
    cq = nextQ;
    cr = nextR;
  }
  return [cq, cr];
}

const FIT_LEVEL_SPECS: readonly FitLevelPartitionSpec[] = [
  {
    order: 1,
    es: 'El panal',
    en: 'The Honeycomb',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [0, 1]], trayRotationOffset: 1 },
      { id: 'p2', cells: [[0, -1], [1, -1]], trayRotationOffset: 2 },
      { id: 'p3', cells: [[-1, 0], [-1, 1]], trayRotationOffset: 1 },
    ],
    stars: [
      { stars: 3, maxMoves: 8, maxSeconds: 35 },
      { stars: 2, maxMoves: 13, maxSeconds: 75 },
    ],
  },
  {
    order: 2,
    es: 'Arco gemelo',
    en: 'Twin Arch',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [2, 0], [2, -1]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[-1, 0], [-1, 1], [0, 1]], trayRotationOffset: 3 },
      { id: 'p3', cells: [[0, -1], [1, -1], [1, -2]], trayRotationOffset: 1 },
    ],
    stars: [
      { stars: 3, maxMoves: 10, maxSeconds: 45 },
      { stars: 2, maxMoves: 16, maxSeconds: 90 },
    ],
  },
  {
    order: 3,
    es: 'La corona',
    en: 'The Crown',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [0, 1]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[1, -1], [2, -1], [2, -2]], trayRotationOffset: 4 },
      { id: 'p3', cells: [[-1, 0], [-2, 1], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p4', cells: [[0, -1], [-1, -1], [-1, -2]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 13, maxSeconds: 55 },
      { stars: 2, maxMoves: 20, maxSeconds: 110 },
    ],
  },
  {
    order: 4,
    es: 'Reloj de arena',
    en: 'Hourglass',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [1, -1], [2, -1]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[-1, 0], [-2, 1], [-1, 1], [0, 1]], trayRotationOffset: 4 },
      { id: 'p3', cells: [[0, -1], [0, -2], [1, -2]], trayRotationOffset: 3 },
      { id: 'p4', cells: [[0, 2], [-1, 2], [1, 1]], trayRotationOffset: 1 },
    ],
    stars: [
      { stars: 3, maxMoves: 14, maxSeconds: 65 },
      { stars: 2, maxMoves: 22, maxSeconds: 120 },
    ],
  },
  {
    order: 5,
    es: 'La brújula',
    en: 'The Compass',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [0, 1], [-1, 1]], trayRotationOffset: 3 },
      { id: 'p2', cells: [[2, 0], [2, -1], [1, -1]], trayRotationOffset: 2 },
      { id: 'p3', cells: [[0, -1], [0, -2], [1, -2]], trayRotationOffset: 5 },
      { id: 'p4', cells: [[-1, 0], [-2, 0], [-2, 1]], trayRotationOffset: 1 },
      { id: 'p5', cells: [[-1, 2], [0, 2], [1, 1]], trayRotationOffset: 4 },
    ],
    stars: [
      { stars: 3, maxMoves: 17, maxSeconds: 75 },
      { stars: 2, maxMoves: 26, maxSeconds: 140 },
    ],
  },
  {
    order: 6,
    es: 'El escudo',
    en: 'The Shield',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [1, -1], [0, -1]], trayRotationOffset: 1 },
      { id: 'p2', cells: [[2, -1], [2, 0], [1, 1], [0, 1]], trayRotationOffset: 3 },
      { id: 'p3', cells: [[-1, 0], [-1, 1], [-2, 1], [-2, 2]], trayRotationOffset: 2 },
      { id: 'p4', cells: [[-1, -1], [0, -2], [1, -2]], trayRotationOffset: 4 },
      { id: 'p5', cells: [[-1, 2], [0, 2], [1, 2]], trayRotationOffset: 5 },
    ],
    stars: [
      { stars: 3, maxMoves: 18, maxSeconds: 85 },
      { stars: 2, maxMoves: 28, maxSeconds: 150 },
    ],
  },
  {
    order: 7,
    es: 'Hexágono completo',
    en: 'Full Hexagon',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [2, 0], [1, -1]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[2, -1], [2, -2], [1, -2], [0, -2]], trayRotationOffset: 4 },
      { id: 'p3', cells: [[0, -1], [-1, -1], [-1, 0], [-2, 0]], trayRotationOffset: 3 },
      { id: 'p4', cells: [[-2, 1], [-2, 2], [-1, 2], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p5', cells: [[0, 1], [1, 1], [0, 2]], trayRotationOffset: 5 },
    ],
    stars: [
      { stars: 3, maxMoves: 19, maxSeconds: 95 },
      { stars: 2, maxMoves: 30, maxSeconds: 165 },
    ],
  },
  {
    order: 8,
    es: 'El anillo',
    en: 'The Ring',
    pieces: [
      { id: 'p1', cells: [[1, 0], [2, 0], [2, -1], [1, -1]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[2, -2], [1, -2], [0, -2], [0, -1]], trayRotationOffset: 3 },
      { id: 'p3', cells: [[-1, -1], [-1, 0], [-2, 0], [-2, 1]], trayRotationOffset: 4 },
      { id: 'p4', cells: [[-2, 2], [-1, 2], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p5', cells: [[0, 1], [1, 1], [0, 2]], trayRotationOffset: 5 },
    ],
    stars: [
      { stars: 3, maxMoves: 20, maxSeconds: 100 },
      { stars: 2, maxMoves: 32, maxSeconds: 180 },
    ],
  },
  {
    order: 9,
    es: 'La mariposa',
    en: 'The Butterfly',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [2, 0], [2, -1]], trayRotationOffset: 3 },
      { id: 'p2', cells: [[1, -1], [1, -2], [2, -2]], trayRotationOffset: 2 },
      { id: 'p3', cells: [[1, 1], [2, 1], [3, 0]], trayRotationOffset: 4 },
      { id: 'p4', cells: [[-1, 0], [-2, 0], [-2, 1], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p5', cells: [[-1, -1], [-2, -1], [-3, 0]], trayRotationOffset: 5 },
      { id: 'p6', cells: [[-1, 2], [-2, 2], [-3, 2]], trayRotationOffset: 2 },
    ],
    stars: [
      { stars: 3, maxMoves: 22, maxSeconds: 110 },
      { stars: 2, maxMoves: 35, maxSeconds: 190 },
    ],
  },
  {
    order: 10,
    es: 'El puente',
    en: 'The Bridge',
    pieces: [
      { id: 'p1', cells: [[-2, 0], [-1, 0], [0, 0], [1, 0]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[2, 0], [3, 0], [3, -1], [2, -1]], trayRotationOffset: 4 },
      { id: 'p3', cells: [[-3, 1], [-2, 1], [-2, 2], [-3, 2]], trayRotationOffset: 1 },
      { id: 'p4', cells: [[0, -1], [1, -1], [1, -2]], trayRotationOffset: 3 },
      { id: 'p5', cells: [[2, 1], [1, 1], [1, 2], [2, 2]], trayRotationOffset: 5 },
      { id: 'p6', cells: [[-2, -1], [-1, -1], [-1, -2]], trayRotationOffset: 2 },
    ],
    stars: [
      { stars: 3, maxMoves: 24, maxSeconds: 120 },
      { stars: 2, maxMoves: 38, maxSeconds: 210 },
    ],
  },
  {
    order: 11,
    es: 'La fortaleza',
    en: 'The Fortress',
    pieces: [
      { id: 'p1', cells: [[1, 0], [2, 0], [2, -1], [3, -1]], trayRotationOffset: 3 },
      { id: 'p2', cells: [[2, -2], [1, -2], [0, -2], [0, -1]], trayRotationOffset: 2 },
      { id: 'p3', cells: [[-1, -1], [-1, 0], [-2, 0], [-2, 1]], trayRotationOffset: 4 },
      { id: 'p4', cells: [[-2, 2], [-1, 2], [-1, 1], [0, 1]], trayRotationOffset: 5 },
      { id: 'p5', cells: [[0, 2], [1, 2], [1, 1], [2, 1]], trayRotationOffset: 1 },
      { id: 'p6', cells: [[-1, -2], [-2, -1], [-3, 0], [-3, 1]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 25, maxSeconds: 130 },
      { stars: 2, maxMoves: 40, maxSeconds: 220 },
    ],
  },
  {
    order: 12,
    es: 'Anillos gemelos',
    en: 'Twin Rings',
    pieces: [
      { id: 'p1', cells: [[1, 0], [1, -1], [0, -1], [-1, 0]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[-1, 1], [0, 1], [0, 2], [-1, 2]], trayRotationOffset: 4 },
      { id: 'p3', cells: [[1, 1], [2, 1], [2, 0], [3, 0]], trayRotationOffset: 3 },
      { id: 'p4', cells: [[3, -1], [3, -2], [2, -2], [1, -2]], trayRotationOffset: 5 },
      { id: 'p5', cells: [[0, -2], [-1, -1], [-2, 0], [-2, 1]], trayRotationOffset: 1 },
      { id: 'p6', cells: [[4, -2], [4, -1], [4, -3]], trayRotationOffset: 2 },
      { id: 'p7', cells: [[-2, 2], [-3, 2], [-3, 1]], trayRotationOffset: 4 },
    ],
    stars: [
      { stars: 3, maxMoves: 28, maxSeconds: 145 },
      { stars: 2, maxMoves: 44, maxSeconds: 240 },
    ],
  },
  {
    order: 13,
    es: 'La ciudadela',
    en: 'The Citadel',
    pieces: [
      { id: 'p1', cells: [[1, 0], [2, 0], [2, -1], [1, -1], [2, -2]], trayRotationOffset: 3 },
      { id: 'p2', cells: [[1, -2], [0, -2], [0, -1], [-1, -1]], trayRotationOffset: 2 },
      { id: 'p3', cells: [[-1, 0], [-2, 0], [-2, 1], [-1, 1]], trayRotationOffset: 4 },
      { id: 'p4', cells: [[0, 1], [1, 1], [0, 2], [1, 2]], trayRotationOffset: 1 },
      { id: 'p5', cells: [[-1, 2], [-2, 2], [-3, 2], [-3, 1]], trayRotationOffset: 5 },
      { id: 'p6', cells: [[3, -1], [3, -2], [3, -3], [2, -3]], trayRotationOffset: 2 },
      { id: 'p7', cells: [[2, 1], [3, 0], [3, 1]], trayRotationOffset: 4 },
    ],
    stars: [
      { stars: 3, maxMoves: 30, maxSeconds: 160 },
      { stars: 2, maxMoves: 46, maxSeconds: 260 },
    ],
  },
  {
    order: 14,
    es: 'El laberinto',
    en: 'The Labyrinth',
    pieces: [
      { id: 'p1', cells: [[0, 0], [1, 0], [1, -1], [2, -1]], trayRotationOffset: 2 },
      { id: 'p2', cells: [[2, -2], [1, -2], [0, -2], [0, -3]], trayRotationOffset: 4 },
      { id: 'p3', cells: [[-1, -2], [-2, -1], [-2, 0], [-1, 0]], trayRotationOffset: 3 },
      { id: 'p4', cells: [[-2, 1], [-1, 1], [-1, 2], [0, 2]], trayRotationOffset: 5 },
      { id: 'p5', cells: [[1, 2], [2, 1], [2, 0], [3, 0]], trayRotationOffset: 1 },
      { id: 'p6', cells: [[3, -1], [3, -2], [4, -2], [4, -3]], trayRotationOffset: 2 },
      { id: 'p7', cells: [[-3, 1], [-3, 2], [-2, 2]], trayRotationOffset: 4 },
      { id: 'p8', cells: [[0, 3], [1, 3], [2, 2]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 32, maxSeconds: 175 },
      { stars: 2, maxMoves: 50, maxSeconds: 280 },
    ],
  },
  {
    order: 15,
    es: 'Gran corona',
    en: 'Grand Crown',
    pieces: [
      { id: 'p1', cells: [[1, 0], [2, 0], [3, 0], [3, -1], [3, -2]], trayRotationOffset: 3 },
      { id: 'p2', cells: [[2, -2], [1, -2], [1, -1], [2, -3], [1, -3]], trayRotationOffset: 2 },
      { id: 'p3', cells: [[0, -1], [-1, -1], [-1, -2], [0, -3]], trayRotationOffset: 4 },
      { id: 'p4', cells: [[-1, 0], [-2, 0], [-3, 0], [-3, 1]], trayRotationOffset: 1 },
      { id: 'p5', cells: [[-2, -1], [-2, -2], [-1, -3], [-3, -1]], trayRotationOffset: 5 },
      { id: 'p6', cells: [[-1, 1], [-1, 2], [-2, 2], [-3, 2]], trayRotationOffset: 2 },
      { id: 'p7', cells: [[0, 1], [1, 1], [1, 2], [0, 2]], trayRotationOffset: 4 },
      { id: 'p8', cells: [[2, 1], [2, 2], [1, 3]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 34, maxSeconds: 195 },
      { stars: 2, maxMoves: 54, maxSeconds: 310 },
    ],
  },
];

function toLevel(spec: FitLevelPartitionSpec): Level {
  const boardCoords: RawCoord[] = [];
  const fitPieces: FitPiece[] = [];

  for (const part of spec.pieces) {
    const [anchorQ, anchorR] = part.cells[0];
    const inverseSteps = -part.trayRotationOffset;
    const relativeCoords: RawCoord[] = part.cells.map(([q, r]) => {
      boardCoords.push(RawCoord.of([q, r]));
      const [rq, rr] = rotateAxial(q - anchorQ, r - anchorR, inverseSteps);
      return RawCoord.of([rq, rr]);
    });
    fitPieces.push(FitPiece.of(PieceId.of(part.id), relativeCoords));
  }

  const thresholds = spec.stars.map((t) =>
    FitStarThreshold.of(
      Count.of(t.stars),
      Count.of(t.maxMoves),
      Count.of(t.maxSeconds),
    ),
  );

  return Level.create({
    schemaVersion: SchemaVersion.of(1),
    id: LevelId.of(`fit-${String(spec.order).padStart(3, '0')}`),
    gameId: GameId.of('hexa-fit'),
    order: LevelNumber.of(spec.order),
    name: LocalizedName.of(spec.es, spec.en),
    board: BoardDefinition.of(TopologyId.of('hex-axial'), boardCoords),
    section: HexaFitSection.of(fitPieces, thresholds),
  });
}

export function buildDefaultFitLevels(): readonly Level[] {
  return FIT_LEVEL_SPECS.map(toLevel);
}
