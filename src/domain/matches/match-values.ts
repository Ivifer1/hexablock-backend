import { DomainError } from '../shared/domain-error.js';
import { ErrorCode } from '../shared/error-code.js';

export class MatchId {
  private constructor(private readonly value: string) {}
  static of(value: string) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      )
    )
      throw new DomainError(ErrorCode.InvalidMatch);
    return new MatchId(value.toLowerCase());
  }

  toString() {
    return this.value;
  }
}

export class MatchSeed {
  private constructor(private readonly value: number) {}
  static of(value: number) {
    if (!Number.isInteger(value) || value < 1 || value > 2147483647)
      throw new DomainError(ErrorCode.InvalidMatch);
    return new MatchSeed(value);
  }

  toNumber() {
    return this.value;
  }
}

function validateCounter(value: number) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new DomainError(ErrorCode.InvalidMatch);
}

export class MatchRevision {
  private constructor(private readonly value: number) {}
  static of(value: number) {
    validateCounter(value);
    return new MatchRevision(value);
  }

  next() {
    return MatchRevision.of(this.value + 1);
  }

  toNumber() {
    return this.value;
  }
}

export class ScoreSequence {
  private constructor(private readonly value: number) {}
  static of(value: number) {
    validateCounter(value);
    return new ScoreSequence(value);
  }

  isInitial() {
    return this.value === 0;
  }

  follows(previous: ScoreSequence) {
    return this.value > previous.value;
  }

  equals(other: ScoreSequence) {
    return this.value === other.value;
  }

  toNumber() {
    return this.value;
  }
}

// The deadline is derived, never set independently or extended by a retry.
export class MatchWindow {
  private constructor(private readonly start: number) {}
  static fromStart(date: Date) {
    if (!Number.isFinite(date.getTime()))
      throw new DomainError(ErrorCode.InvalidMatch);
    return new MatchWindow(date.getTime());
  }

  static schedule(now: Date) {
    return new MatchWindow(now.getTime() + 3000);
  }

  startMilliseconds() {
    return this.start;
  }

  deadlineMilliseconds() {
    return this.start + 180000;
  }

  hasStarted(now: Date) {
    return now.getTime() >= this.start;
  }

  expired(now: Date) {
    return now.getTime() >= this.deadlineMilliseconds();
  }
}

export interface BoardSnapshotCell {
  readonly key: string;
  readonly tokens: readonly string[];
}

const MAX_BOARD_SNAPSHOT_CELLS = 64;
const MAX_BOARD_SNAPSHOT_TOKENS_PER_CELL = 32;
const MAX_BOARD_KEY_LENGTH = 16;
const MAX_BOARD_TOKEN_LENGTH = 24;

export class BoardSnapshot {
  private constructor(private readonly cells: readonly BoardSnapshotCell[]) {}

  static of(cells: readonly BoardSnapshotCell[]): BoardSnapshot {
    if (cells.length > MAX_BOARD_SNAPSHOT_CELLS) {
      throw new DomainError(ErrorCode.InvalidMatch);
    }
    const seen = new Set<string>();
    const normalized: BoardSnapshotCell[] = [];
    for (const cell of cells) {
      if (
        typeof cell.key !== 'string' ||
        cell.key.length === 0 ||
        cell.key.length > MAX_BOARD_KEY_LENGTH ||
        seen.has(cell.key) ||
        cell.tokens.length > MAX_BOARD_SNAPSHOT_TOKENS_PER_CELL
      ) {
        throw new DomainError(ErrorCode.InvalidMatch);
      }
      for (const token of cell.tokens) {
        if (
          typeof token !== 'string' ||
          token.length === 0 ||
          token.length > MAX_BOARD_TOKEN_LENGTH
        ) {
          throw new DomainError(ErrorCode.InvalidMatch);
        }
      }
      seen.add(cell.key);
      normalized.push(
        Object.freeze({
          key: cell.key,
          tokens: Object.freeze([...cell.tokens]),
        }),
      );
    }
    normalized.sort((a, b) => a.key.localeCompare(b.key));
    return new BoardSnapshot(Object.freeze(normalized));
  }

  toCells(): readonly BoardSnapshotCell[] {
    return this.cells;
  }

  equals(other: BoardSnapshot): boolean {
    if (this.cells.length !== other.cells.length) return false;
    for (let i = 0; i < this.cells.length; i += 1) {
      const a = this.cells[i];
      const b = other.cells[i];
      if (a.key !== b.key || a.tokens.length !== b.tokens.length) return false;
      for (let j = 0; j < a.tokens.length; j += 1) {
        if (a.tokens[j] !== b.tokens[j]) return false;
      }
    }
    return true;
  }
}
