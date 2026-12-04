import { GameId } from '../../domain/game/game-id.js';
import { BoardDefinition } from '../../domain/level/board-definition.js';
import { LevelId } from '../../domain/level/level-id.js';
import { LevelNumber } from '../../domain/level/level-number.js';
import { Level } from '../../domain/level/level.js';
import { LocalizedName } from '../../domain/level/localized-name.js';
import { RawCoord } from '../../domain/level/raw-coord.js';
import { SchemaVersion } from '../../domain/level/schema-version.js';
import {
  ColorId,
  HexaSortSection,
  Seed,
} from '../../domain/level/sort/hexa-sort-section.js';
import { TopologyId } from '../../domain/level/topology-id.js';
import { Count } from '../../domain/shared/count.js';
import { Optional } from '../../domain/shared/optional.js';

const RADIUS_2_HEX_CELLS: readonly (readonly [number, number])[] = [
  [-2, 0],
  [-2, 1],
  [-2, 2],
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [-1, 2],
  [0, -2],
  [0, -1],
  [0, 0],
  [0, 1],
  [0, 2],
  [1, -2],
  [1, -1],
  [1, 0],
  [1, 1],
  [2, -2],
  [2, -1],
  [2, 0],
];

interface SortSeedSpec {
  readonly order: number;
  readonly nameEs: string;
  readonly nameEn: string;
  readonly clearedStacks: number;
  readonly colors: readonly string[];
  readonly minHeight: number;
  readonly maxHeight: number;
  readonly seed: number;
}

const SORT_SEED_SPECS: readonly SortSeedSpec[] = [
  {
    order: 1,
    nameEs: 'Primeros colores',
    nameEn: 'First colours',
    clearedStacks: 3,
    colors: ['tone-1', 'tone-2', 'tone-3'],
    minHeight: 3,
    maxHeight: 5,
    seed: 1001,
  },
  {
    order: 2,
    nameEs: 'Cascada inicial',
    nameEn: 'Opening cascade',
    clearedStacks: 4,
    colors: ['tone-1', 'tone-2', 'tone-3'],
    minHeight: 3,
    maxHeight: 5,
    seed: 1002,
  },
  {
    order: 3,
    nameEs: 'Cuatro tonos',
    nameEn: 'Four tones',
    clearedStacks: 4,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4'],
    minHeight: 2,
    maxHeight: 5,
    seed: 1003,
  },
  {
    order: 4,
    nameEs: 'Cruce cromático',
    nameEn: 'Chromatic cross',
    clearedStacks: 5,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4'],
    minHeight: 2,
    maxHeight: 5,
    seed: 1004,
  },
  {
    order: 5,
    nameEs: 'Cinco espectros',
    nameEn: 'Five spectra',
    clearedStacks: 6,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5'],
    minHeight: 2,
    maxHeight: 6,
    seed: 1005,
  },
  {
    order: 6,
    nameEs: 'Torre en cadena',
    nameEn: 'Chain tower',
    clearedStacks: 6,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5'],
    minHeight: 3,
    maxHeight: 6,
    seed: 1006,
  },
  {
    order: 7,
    nameEs: 'Equilibrio hexagonal',
    nameEn: 'Hexagonal balance',
    clearedStacks: 7,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5'],
    minHeight: 3,
    maxHeight: 6,
    seed: 1007,
  },
  {
    order: 8,
    nameEs: 'Prisma completo',
    nameEn: 'Full prism',
    clearedStacks: 8,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5', 'tone-6'],
    minHeight: 3,
    maxHeight: 7,
    seed: 1008,
  },
  {
    order: 9,
    nameEs: 'Reacción en cadena',
    nameEn: 'Chain reaction',
    clearedStacks: 9,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5', 'tone-6'],
    minHeight: 3,
    maxHeight: 7,
    seed: 1009,
  },
  {
    order: 10,
    nameEs: 'Maestro del orden',
    nameEn: 'Sort master',
    clearedStacks: 10,
    colors: ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5', 'tone-6'],
    minHeight: 4,
    maxHeight: 7,
    seed: 1010,
  },
];

export function buildDefaultSortLevels(): readonly Level[] {
  const schemaVersion = SchemaVersion.of(1);
  const gameId = GameId.of('hexa-sort');
  const topology = TopologyId.of('hex-axial');
  const cells = RADIUS_2_HEX_CELLS.map(([q, r]) => RawCoord.of([q, r]));
  const board = BoardDefinition.of(topology, cells);

  return SORT_SEED_SPECS.map((spec) => {
    const padded = String(spec.order).padStart(3, '0');
    return Level.create({
      schemaVersion,
      id: LevelId.of(`sort-${padded}`),
      gameId,
      order: LevelNumber.of(spec.order),
      name: LocalizedName.of(spec.nameEs, spec.nameEn),
      board,
      section: HexaSortSection.of(
        Count.of(spec.clearedStacks),
        spec.colors.map((color) => ColorId.of(color)),
        Count.of(spec.minHeight),
        Count.of(spec.maxHeight),
        Optional.of(Seed.of(spec.seed)),
      ),
    });
  });
}
