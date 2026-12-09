import {
  FitPiece,
  FitStarThreshold,
  HexaFitSection,
  PieceId,
} from '../../../src/domain/level/fit/hexa-fit-section.js';
import { Count } from '../../../src/domain/shared/count.js';
import { RawCoord } from '../../../src/domain/level/raw-coord.js';
import { SectionKey } from '../../../src/domain/level/section-key.js';
import { levelFrom, sparse } from '../../domain/level/level-fixture.js';
import { LevelMother } from './level.mother.js';
import {
  LineTopology,
  realLevelValidator,
} from './level-validation.test-api.js';
import { observeLevelAction, type LevelOutcome } from './level-observation.js';

export class FitLevelTestAPI {
  private input = LevelMother.singleCellFit();
  private forged = false;
  private sparseCollection?: string;
  private outcome: LevelOutcome = { accepted: false };

  givenDocumentedLevel(): this {
    this.input = LevelMother.documentedFit();
    return this;
  }
  givenPieceList(
    pieces: readonly { id: string; at: readonly (readonly number[])[] }[],
  ): this {
    this.input = LevelMother.twoCellFit();
    this.input.fit.pieces = pieces.map((p) => ({
      id: p.id,
      cells: p.at.map((c) => [...c]),
    }));
    return this;
  }
  givenPieceCells(cells: readonly (readonly number[])[]): this {
    this.input = LevelMother.twoCellFit();
    this.input.fit.pieces =
      cells.length === 0
        ? [
            { id: 'empty', cells: [] },
            {
              id: 'valid',
              cells: [
                [0, 0],
                [1, 0],
              ],
            },
          ]
        : [{ id: 'test', cells: cells.map((c) => [...c]) }];
    return this;
  }
  givenPieceAreaMismatch(): this {
    this.input = LevelMother.documentedFit();
    this.input.fit.pieces = [{ id: 'p1', cells: [[0, 0]] }];
    return this;
  }
  givenStarThresholds(entries: readonly (readonly number[])[]): this {
    this.input.fit.stars = entries.map(([stars, maxMoves, maxSeconds]) => ({
      stars,
      maxMoves,
      maxSeconds,
    }));
    return this;
  }
  givenLineBoardWithPiece(cells: readonly (readonly number[])[]): this {
    this.input.board = { topology: 'test-line', cells: [[0], [1]] };
    this.input.fit.pieces = [{ id: 'p1', cells: cells.map((c) => [...c]) }];
    return this;
  }
  givenOnlyMatchingSectionKey(): this {
    this.forged = true;
    return this;
  }
  givenSparseCollection(collection: string): this {
    this.sparseCollection = collection;
    return this;
  }
  whenLevelIsValidated(): this {
    this.outcome = observeLevelAction(() => {
      const validator = realLevelValidator();
      validator.registerTopology(new LineTopology('test-line'));
      const pieces = this.input.fit.pieces.map((p) =>
        FitPiece.of(
          PieceId.of(p.id),
          p.cells.map((c) => RawCoord.of(c)),
        ),
      );
      const stars = this.input.fit.stars.map((t) =>
        FitStarThreshold.of(
          Count.of(t.stars),
          Count.of(t.maxMoves),
          Count.of(t.maxSeconds),
        ),
      );
      if (this.sparseCollection === 'cells')
        FitPiece.of(PieceId.of('p1'), sparse<RawCoord>(1));
      const section = this.forged
        ? { sectionKey: () => SectionKey.of('fit') }
        : HexaFitSection.of(
            this.sparseCollection === 'pieces' ? sparse<FitPiece>(1) : pieces,
            this.sparseCollection === 'thresholds'
              ? sparse<FitStarThreshold>(1)
              : stars,
          );
      validator.validate(levelFrom(this.input, section));
    });
    return this;
  }
  observedOutcome(): LevelOutcome {
    return { ...this.outcome };
  }
}
