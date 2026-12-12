import { expect } from 'vitest';
import { GameId } from '../../../src/domain/game/game-id.js';
import { Count } from '../../../src/domain/shared/count.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import type { Level } from '../../../src/domain/level/level.js';
import { LevelValidator } from '../../../src/domain/level/level-validator.js';
import { RawCoord } from '../../../src/domain/level/raw-coord.js';
import { SectionKey } from '../../../src/domain/level/section-key.js';
import { TopologyId } from '../../../src/domain/level/topology-id.js';
import type { ILevelSectionValidator } from '../../../src/domain/level/level-section-validator.js';
import type { IBoardTopology } from '../../../src/domain/level/topology/board-topology.js';
import { HexAxialTopology } from '../../../src/domain/level/topology/hex-axial-topology.js';
import { HexaFitSectionValidator } from '../../../src/domain/level/fit/hexa-fit-section-validator.js';
import { HexaSortSectionValidator } from '../../../src/domain/level/sort/hexa-sort-section-validator.js';
import { LevelMother } from './level.mother.js';
import { observeLevelAction, type LevelOutcome } from './level-observation.js';

export class LineTopology implements IBoardTopology {
  constructor(private readonly name = 'fake-line') {}
  id(): TopologyId {
    return TopologyId.of(this.name);
  }
  coordinateSize(): Count {
    return Count.of(1);
  }
  neighbors(coord: RawCoord): readonly RawCoord[] {
    return [
      coord.translated(RawCoord.of([-1])),
      coord.translated(RawCoord.of([1])),
    ];
  }
}

class ConfigurableSectionValidator implements ILevelSectionValidator {
  constructor(
    private readonly key: string,
    private readonly reject: boolean,
  ) {}
  sectionKey(): SectionKey {
    return SectionKey.of(this.key);
  }
  validate(): void {
    if (this.reject) throw new DomainError(ErrorCode.InvalidFitSection);
  }
}

export function realLevelValidator(): LevelValidator {
  const validator = new LevelValidator();
  validator.registerTopology(new HexAxialTopology());
  validator.registerSection(
    GameId.of('hexa-fit'),
    new HexaFitSectionValidator(),
  );
  validator.registerSection(
    GameId.of('hexa-sort'),
    new HexaSortSectionValidator(),
  );
  return validator;
}

export class LevelValidationTestAPI {
  private input = LevelMother.commonLevel();
  private section = 'fake';
  private validator = new LevelValidator();
  private outcome: LevelOutcome = { accepted: false };
  private key?: string;
  private level?: Level;

  constructor() {
    this.validator.registerTopology(new HexAxialTopology());
    this.validator.registerSection(
      GameId.of('fake-game'),
      new ConfigurableSectionValidator('fake', false),
    );
  }
  givenSingleCellBoard(): this {
    return this.givenBoard('hex-axial', LevelMother.boardCells('single'));
  }

  givenConnectedHexBoard(): this {
    return this.givenBoard('hex-axial', LevelMother.boardCells('connected'));
  }

  givenConnectedDiagonalHexBoard(): this {
    return this.givenBoard('hex-axial', LevelMother.boardCells('diagonal'));
  }

  givenConnectedLineBoard(): this {
    return this.givenBoard('fake-line', LevelMother.boardCells('line'));
  }

  givenSeparatedHexBoard(): this {
    return this.givenBoard(
      'hex-axial',
      LevelMother.boardCells('separated'),
    ).givenRejectingSection();
  }

  givenDiagonallySeparatedHexBoard(): this {
    return this.givenBoard(
      'hex-axial',
      LevelMother.boardCells('diagonally-separated'),
    ).givenRejectingSection();
  }

  givenSeparatedLineBoard(): this {
    return this.givenBoard(
      'fake-line',
      LevelMother.boardCells('separated-line'),
    ).givenRejectingSection();
  }

  givenEmptyBoard(): this {
    return this.givenBoard('hex-axial', LevelMother.boardCells('empty'));
  }

  givenRepeatedBoardCell(): this {
    return this.givenBoard('hex-axial', LevelMother.boardCells('repeated'));
  }

  thenLevelShouldBeAccepted(): this {
    expect(this.outcome).toEqual({ accepted: true });
    return this;
  }

  thenDisconnectedBoardShouldBeRejected(): this {
    expect(this.outcome).toEqual({
      accepted: false,
      code: 'BOARD_NOT_CONNECTED',
    });
    return this;
  }

  thenInvalidBoardShouldBeRejected(): this {
    expect(this.outcome).toEqual({ accepted: false, code: 'INVALID_BOARD' });
    return this;
  }

  givenBoard(topology: string, cells: readonly (readonly number[])[]): this {
    this.input.board = { topology, cells: cells.map((c) => [...c]) };
    if (topology === 'fake-line')
      this.validator.registerTopology(new LineTopology());
    return this;
  }
  givenSection(key: string): this {
    this.section = key;
    return this;
  }
  givenGame(gameId: string): this {
    this.input.gameId = gameId;
    return this;
  }
  givenNoRegisteredGames(): this {
    this.validator = new LevelValidator();
    return this;
  }
  givenRejectingSection(): this {
    this.validator.registerSection(
      GameId.of('fake-game'),
      new ConfigurableSectionValidator('fake', true),
    );
    return this;
  }
  givenExtensionGame(): this {
    this.input.gameId = 'extra-game';
    this.section = 'extra';
    this.validator.registerSection(
      GameId.of('extra-game'),
      new ConfigurableSectionValidator('extra', false),
    );
    return this;
  }
  givenExtensionRulesRejectingLevel(): this {
    this.validator.registerSection(
      GameId.of('extra-game'),
      new ConfigurableSectionValidator('extra', true),
    );
    return this;
  }
  whenLevelIsValidated(): this {
    this.outcome = observeLevelAction(() => {
      this.level = LevelMother.commonCandidate(this.input, {
        sectionKey: () => SectionKey.of(this.section),
      });
      this.validator.validate(this.level);
    });
    return this;
  }
  whenSectionKeyIsRequested(): this {
    this.outcome = observeLevelAction(() => {
      this.key = this.validator
        .sectionKeyOf(GameId.of(this.input.gameId))
        .toString();
    });
    return this;
  }
  observedOutcome(): LevelOutcome {
    return { ...this.outcome };
  }
  selectedSectionKey(): string | undefined {
    return this.key;
  }
}
