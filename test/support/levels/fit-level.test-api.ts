import { expect } from 'vitest';
import {
  FitPiece,
  FitStarThreshold,
  HexaFitSection,
  PieceId,
} from '../../../src/domain/level/fit/hexa-fit-section.js';
import { Count } from '../../../src/domain/shared/count.js';
import { RawCoord } from '../../../src/domain/level/raw-coord.js';
import { SectionKey } from '../../../src/domain/level/section-key.js';
import { levelFrom, sparse } from './level-fixture.js';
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

  givenPiecesWithUniqueNames(): this {
    return this.givenPieceList([
      { id: 'first', at: [[0, 0]] },
      { id: 'second', at: [[0, 0]] },
    ]);
  }

  givenNoPieces(): this {
    return this.givenPieceList([]);
  }

  givenPiecesWithRepeatedNames(): this {
    return this.givenPieceList([
      { id: 'same', at: [[0, 0]] },
      { id: 'same', at: [[0, 0]] },
    ]);
  }

  givenConnectedPieceWithOrigin(): this {
    return this.givenPieceCells([
      [0, 0],
      [1, 0],
    ]);
  }

  givenEmptyPiece(): this {
    return this.givenPieceCells([]);
  }

  givenPieceWithRepeatedCell(): this {
    return this.givenPieceCells([
      [0, 0],
      [0, 0],
    ]);
  }

  givenPieceWithoutOrigin(): this {
    return this.givenPieceCells([
      [1, 0],
      [2, 0],
    ]);
  }

  givenPieceWithIncompatibleDimensions(): this {
    return this.givenPieceCells([[0, 0], [1]]);
  }

  givenDisconnectedPiece(): this {
    return this.givenPieceCells([
      [0, 0],
      [2, 0],
    ]);
  }

  givenPiecesCoverTheBoardArea(): this {
    return this.givenConnectedPieceWithOrigin();
  }

  givenPiecesSmallerThanBoardArea(): this {
    return this.givenPieceCells([[0, 0]]);
  }

  givenPiecesLargerThanBoardArea(): this {
    return this.givenPieceCells([
      [0, 0],
      [1, 0],
      [2, 0],
    ]);
  }

  thenLevelShouldBeAccepted(): this {
    expect(this.outcome).toEqual({ accepted: true });
    return this;
  }

  thenFitDefinitionShouldBeRejected(): this {
    expect(this.outcome).toEqual({
      accepted: false,
      code: 'INVALID_FIT_SECTION',
    });
    return this;
  }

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
  givenNoStarThresholds(): this {
    this.input.fit.stars = [];
    return this;
  }

  givenStarThreshold(threshold: {
    stars: number;
    moves: number;
    seconds: number;
  }): this {
    this.input.fit.stars.push(
      LevelMother.starThreshold(
        threshold.stars,
        threshold.moves,
        threshold.seconds,
      ),
    );
    return this;
  }

  thenNegativeStarLimitShouldBeRejected(): this {
    expect(this.outcome).toEqual({ accepted: false, code: 'INVALID_COUNT' });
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
      if (!this.forged && !this.sparseCollection) {
        validator.validate(LevelMother.fitCandidate(this.input));
        return;
      }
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
