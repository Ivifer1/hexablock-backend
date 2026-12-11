import { RawCoord } from '../../../src/domain/level/raw-coord.js';
import { BoardDefinition } from '../../../src/domain/level/board-definition.js';
import { TopologyId } from '../../../src/domain/level/topology-id.js';
import { HexAxialTopology } from '../../../src/domain/level/topology/hex-axial-topology.js';
import { LevelValuesMother } from './level.mother.js';
import { observeLevelAction, type LevelOutcome } from './level-observation.js';

export class BoardTestAPI {
  private input = LevelValuesMother.coordinate();
  private cells = LevelValuesMother.board();
  private offset = [0, 0, 0];
  private coordinate?: RawCoord;
  private translation?: RawCoord;
  private definition?: BoardDefinition;
  private boardInput: RawCoord[] = [];
  private outcome: LevelOutcome = { accepted: false };
  private neighbors: readonly RawCoord[] = [];
  private topology?: HexAxialTopology;

  givenCoordinate(values: readonly number[]): this {
    this.input = [...values];
    return this;
  }
  givenMissingCoordinateComponents(missing: string): this {
    this.input = [];
    this.input.length = 2;
    if (missing === 'first') this.input[1] = 0;
    if (missing === 'last') this.input[0] = 0;
    return this;
  }
  givenOffset(values: readonly number[]): this {
    this.offset = [...values];
    return this;
  }
  givenBoardCells(cells: readonly (readonly number[])[]): this {
    this.cells = cells.map((c) => [...c]);
    return this;
  }
  whenCoordinateIsBuilt(): this {
    this.outcome = observeLevelAction(() => {
      this.coordinate = RawCoord.of(this.input);
    });
    return this;
  }
  whenCoordinateIsTranslated(): this {
    this.coordinate = RawCoord.of(this.input);
    this.outcome = observeLevelAction(() => {
      this.translation = this.coordinate!.translated(RawCoord.of(this.offset));
    });
    return this;
  }
  whenSourceCoordinateChanges(): this {
    this.input[0] = 9;
    return this;
  }
  whenBoardIsBuilt(): this {
    this.outcome = observeLevelAction(() => {
      this.boardInput = this.cells.map((c) => RawCoord.of(c));
      this.definition = BoardDefinition.of(
        TopologyId.of('hex-axial'),
        this.boardInput,
      );
    });
    return this;
  }
  whenSourceBoardChanges(): this {
    this.boardInput.push(RawCoord.of([9, 9]));
    return this;
  }
  whenExposedBoardCellsChange(): this {
    Reflect.set(this.definition!.cells, '0', RawCoord.of([9, 9]));
    return this;
  }
  whenHexNeighborsAreRequested(): this {
    this.topology = new HexAxialTopology();
    this.neighbors = this.topology.neighbors(RawCoord.of(this.input));
    return this;
  }
  observedOutcome(): LevelOutcome {
    return { ...this.outcome };
  }
  coordinateValues(): readonly number[] {
    return this.coordinate!.toArray();
  }
  coordinateSize(): number {
    return this.coordinate!.size().toNumber();
  }
  translatedValues(): readonly number[] {
    return this.translation!.toArray();
  }
  offsetValues(): readonly number[] {
    return RawCoord.of(this.offset).toArray();
  }
  coordinateEquals(values: readonly number[]): boolean {
    return this.coordinate!.equals(RawCoord.of(values));
  }
  boardValues() {
    return {
      topology: this.definition!.topology.toString(),
      cells: this.definition!.cells.map((c) => c.toArray()),
    };
  }
  hexNeighbors() {
    return {
      topology: this.topology!.id().toString(),
      size: this.topology!.coordinateSize().toNumber(),
      cells: this.neighbors.map((c) => c.toArray()),
    };
  }
}
