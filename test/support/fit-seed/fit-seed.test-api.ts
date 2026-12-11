import type { ILevelRepository } from '../../../src/application/ports/level-repository.js';
import type { GameId } from '../../../src/domain/game/game-id.js';
import type { Level } from '../../../src/domain/level/level.js';
import type { LevelId } from '../../../src/domain/level/level-id.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { createLevelValidator } from '../../../src/infrastructure/levels/create-level-validator.js';
import {
  seedFitLevelsIdempotently,
  type SeedFitLevelsSummary,
} from '../../../src/infrastructure/bootstrap/seed-fit-levels.command.js';
import { FitSeedMother } from './fit-seed.mother.js';

class SeedRepository implements ILevelRepository {
  readonly records = new Map<string, Level>();
  loseReplacement = false;
  duplicateOnCreate: 'confirmed' | 'missing' | undefined;
  unavailable = false;
  async list(game: GameId): Promise<readonly Level[]> {
    return [...this.records.values()].filter((level) =>
      level.gameId.equals(game),
    );
  }
  async findById(id: LevelId): Promise<Optional<Level>> {
    const level = this.records.get(id.toString());
    return level ? Optional.of(level) : Optional.empty();
  }
  async create(level: Level): Promise<void> {
    if (this.unavailable) throw new Error('Prepared write failure');
    if (this.duplicateOnCreate) {
      if (this.duplicateOnCreate === 'confirmed')
        this.records.set(level.id.toString(), level);
      this.duplicateOnCreate = undefined;
      throw new DomainError(ErrorCode.LevelIdTaken);
    }
    if (this.records.has(level.id.toString()))
      throw new DomainError(ErrorCode.LevelIdTaken);
    if (
      [...this.records.values()].some(
        (stored) =>
          stored.gameId.equals(level.gameId) &&
          stored.order.toNumber() === level.order.toNumber(),
      )
    ) {
      throw new DomainError(ErrorCode.LevelOrderTaken);
    }
    this.records.set(level.id.toString(), level);
  }
  async replace(level: Level): Promise<boolean> {
    const id = level.id.toString();
    if (this.loseReplacement) this.records.delete(id);
    if (!this.records.has(id)) return false;
    this.records.set(id, level);
    return true;
  }
  async delete(id: LevelId): Promise<boolean> {
    return this.records.delete(id.toString());
  }
}

export class FitSeedTestAPI {
  private readonly repository = new SeedRepository();
  private summary: SeedFitLevelsSummary | null = null;
  private failure: unknown;
  givenExistingLevels(): this {
    for (const level of FitSeedMother.levels())
      this.repository.records.set(level.id.toString(), level);
    return this;
  }
  givenOlderLevel(): this {
    const level = FitSeedMother.olderLevel();
    this.repository.records.set(level.id.toString(), level);
    return this;
  }
  givenConflictingOrder(): this {
    const level = FitSeedMother.conflictingLevel();
    this.repository.records.set(level.id.toString(), level);
    return this;
  }
  givenLostReplacement(): this {
    this.givenOlderLevel();
    this.repository.loseReplacement = true;
    return this;
  }
  givenConcurrentInsert(confirmed: boolean): this {
    this.repository.duplicateOnCreate = confirmed ? 'confirmed' : 'missing';
    return this;
  }
  givenUnavailableWrites(): this {
    this.repository.unavailable = true;
    return this;
  }
  async whenSeedRuns(replaceExisting = false): Promise<void> {
    this.summary = null;
    this.failure = undefined;
    try {
      this.summary = await seedFitLevelsIdempotently(
        FitSeedMother.levels(),
        this.repository,
        createLevelValidator(),
        { replaceExisting },
      );
    } catch (error) {
      this.failure = error;
    }
  }
  whenDefinitionsAreValidated(): void {
    for (const level of FitSeedMother.levels())
      createLevelValidator().validate(level);
  }
  result(): SeedFitLevelsSummary | null {
    return this.summary;
  }
  failed(): boolean {
    return this.failure !== undefined;
  }
  storedIds(): string[] {
    return [...this.repository.records.keys()].sort();
  }
  storedName(id = 'fit-001'): string | undefined {
    return this.repository.records.get(id)?.name.toRecord().en;
  }
  definitionIds(): string[] {
    return FitSeedMother.levels().map((level) => level.id.toString());
  }
  definitionCount(): number {
    return FitSeedMother.levels().length;
  }
}
