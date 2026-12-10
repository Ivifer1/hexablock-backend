import { expect } from 'vitest';
import type { ILevelRepository } from '../../../src/application/ports/level-repository.js';
import { CreateLevelUseCase } from '../../../src/application/use-cases/create-level.use-case.js';
import { DeleteLevelUseCase } from '../../../src/application/use-cases/delete-level.use-case.js';
import { GetLevelUseCase } from '../../../src/application/use-cases/get-level.use-case.js';
import { ListLevelsUseCase } from '../../../src/application/use-cases/list-levels.use-case.js';
import { ReplaceLevelUseCase } from '../../../src/application/use-cases/replace-level.use-case.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import { HexaFitSectionValidator } from '../../../src/domain/level/fit/hexa-fit-section-validator.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { LevelValidator } from '../../../src/domain/level/level-validator.js';
import type { Level } from '../../../src/domain/level/level.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { LevelOperationsMother } from './level-operations.mother.js';

class InMemoryLevels implements ILevelRepository {
  readonly records = new Map<string, Level>();
  readAttempted = false;
  requestedGame: string | null = null;
  unavailable = false;

  private assertReadable(): void {
    this.readAttempted = true;
    if (this.unavailable) throw new Error('Prepared level read failure');
  }

  async list(gameId: GameId): Promise<readonly Level[]> {
    this.assertReadable();
    this.requestedGame = gameId.toString();
    return [...this.records.values()].filter((level) =>
      level.gameId.equals(gameId),
    );
  }

  async findById(id: LevelId): Promise<Optional<Level>> {
    this.assertReadable();
    const level = this.records.get(id.toString());
    return level ? Optional.of(level) : Optional.empty();
  }

  async create(level: Level): Promise<void> {
    this.records.set(level.id.toString(), level);
  }

  async replace(level: Level): Promise<boolean> {
    const id = level.id.toString();
    if (!this.records.has(id)) return false;
    this.records.set(id, level);
    return true;
  }

  async delete(id: LevelId): Promise<boolean> {
    return this.records.delete(id.toString());
  }
}

function snapshot(level: Level) {
  return {
    id: level.id.toString(),
    gameId: level.gameId.toString(),
    name: level.name.toRecord(),
    order: level.order.toNumber(),
  };
}

export class LevelOperationsTestAPI {
  private readonly repository = new InMemoryLevels();
  private readonly readiness = { assertReady: async () => {} };
  private result: readonly ReturnType<typeof snapshot>[] = [];
  private failure: unknown;
  private succeeded = false;

  private hasExistingLevels = false;
  private requestedGame = 'hexa-fit';
  private requestedLevel = 'fit-001';

  givenExistingLevels(): this {
    this.hasExistingLevels = true;
    return this;
  }
  givenAGameWithoutLevels(): this {
    this.requestedGame = 'hexa-lines';
    return this;
  }
  givenTheLevelDoesNotExist(): this {
    this.hasExistingLevels = false;
    return this;
  }
  givenANewLevel(): this {
    this.hasExistingLevels = false;
    return this;
  }
  private prepareLevels(): void {
    if (!this.hasExistingLevels) return;
    for (const level of [
      LevelOperationsMother.firstFitLevel(),
      LevelOperationsMother.sortLevel(),
    ]) {
      this.repository.records.set(level.id.toString(), level);
    }
  }

  givenUnavailableReads(): this {
    this.repository.unavailable = true;
    return this;
  }

  async whenLevelsAreListed(): Promise<void> {
    await this.capture(async () => {
      const validator = new LevelValidator();
      validator.registerSection(
        GameId.of('hexa-fit'),
        new HexaFitSectionValidator(),
      );
      const levels = await new ListLevelsUseCase(
        this.repository,
        validator,
      ).execute(GameId.of(this.requestedGame));
      this.result = levels.map(snapshot);
    });
  }

  async whenLevelIsRead(): Promise<void> {
    await this.capture(async () => {
      const level = await new GetLevelUseCase(this.repository).execute(
        LevelId.of(this.requestedLevel),
      );
      this.result = [snapshot(level)];
    });
  }

  async whenLevelIsCreated(): Promise<void> {
    await this.capture(async () => {
      const level = await new CreateLevelUseCase(
        this.repository,
        this.readiness,
      ).execute(LevelOperationsMother.firstFitLevel());
      this.result = [snapshot(level)];
    });
  }

  async whenLevelIsReplaced(): Promise<void> {
    await this.capture(async () => {
      const level = await new ReplaceLevelUseCase(
        this.repository,
        this.readiness,
      ).execute(LevelOperationsMother.updatedFitLevel());
      this.result = [snapshot(level)];
    });
  }

  async whenLevelIsDeleted(): Promise<void> {
    await this.capture(async () => {
      await new DeleteLevelUseCase(this.repository, this.readiness).execute(
        LevelId.of('fit-001'),
      );
    });
  }

  resultSnapshot(): readonly ReturnType<typeof snapshot>[] {
    return this.result;
  }

  storedLevel(id = 'fit-001'): ReturnType<typeof snapshot> | null {
    const level = this.repository.records.get(id);
    return level ? snapshot(level) : null;
  }

  storedCount(): number {
    return this.repository.records.size;
  }

  readWasAttempted(): boolean {
    return this.repository.readAttempted;
  }

  operationSucceeded(): boolean {
    return this.succeeded;
  }

  failureCode(): string | null {
    return this.failure instanceof DomainError ? this.failure.code : null;
  }

  failureMessage(): string | null {
    return this.failure instanceof Error ? this.failure.message : null;
  }

  private async capture(action: () => Promise<void>): Promise<void> {
    this.prepareLevels();
    this.result = [];
    this.failure = undefined;
    this.succeeded = false;
    try {
      await action();
      this.succeeded = true;
    } catch (error) {
      this.failure = error;
    }
  }
  thenTheGameWithoutLevelsShouldBeRejectedBeforeReading(): void {
    expect(this.failureCode()).toBe('UNKNOWN_GAME');
    expect(this.operationSucceeded()).toBe(false);
    expect(this.readWasAttempted()).toBe(false);
    expect(this.resultSnapshot()).toEqual([]);
  }

  thenTheUnavailableListShouldHaveNoResult(): void {
    expect(this.failureMessage()).toBe('Prepared level read failure');
    expect(this.operationSucceeded()).toBe(false);
    expect(this.resultSnapshot()).toEqual([]);
    expect(this.storedCount()).toBe(0);
  }

  thenTheUnavailableLevelShouldHaveNoResult(): void {
    expect(this.failureMessage()).toBe('Prepared level read failure');
    expect(this.operationSucceeded()).toBe(false);
    expect(this.resultSnapshot()).toEqual([]);
    expect(this.storedCount()).toBe(0);
  }

  thenOnlyTheRequestedGamesDefinitionsShouldBeReturned(): void {
    expect(this.repository.requestedGame).toBe('hexa-fit');
    expect(this.resultSnapshot()).toEqual([
      {
        id: 'fit-001',
        gameId: 'hexa-fit',
        order: 1,
        name: { es: 'First level', en: 'First level' },
      },
    ]);
    expect(this.operationSucceeded()).toBe(true);
    expect(this.storedCount()).toBe(2);
  }

  thenTheExistingDefinitionShouldBeReturned(): void {
    expect(this.resultSnapshot()).toEqual([
      {
        id: 'fit-001',
        gameId: 'hexa-fit',
        order: 1,
        name: { es: 'First level', en: 'First level' },
      },
    ]);
    expect(this.operationSucceeded()).toBe(true);
    expect(this.storedCount()).toBe(2);
  }

  thenTheMissingDefinitionShouldBeReported(): void {
    expect(this.failureCode()).toBe('LEVEL_NOT_FOUND');
    expect(this.operationSucceeded()).toBe(false);
    expect(this.resultSnapshot()).toEqual([]);
    expect(this.storedCount()).toBe(0);
  }

  thenTheNewDefinitionShouldBeStoredAndReturned(): void {
    const expected = {
      id: 'fit-001',
      gameId: 'hexa-fit',
      order: 1,
      name: { es: 'First level', en: 'First level' },
    };
    expect(this.storedLevel()).toEqual(expected);
    expect(this.resultSnapshot()).toEqual([expected]);
    expect(this.operationSucceeded()).toBe(true);
    expect(this.storedCount()).toBe(1);
  }
  thenOnlyTheSelectedDefinitionShouldBeReplaced(): void {
    const expected = {
      id: 'fit-001',
      gameId: 'hexa-fit',
      order: 1,
      name: { es: 'Updated level', en: 'Updated level' },
    };
    expect(this.storedLevel()).toEqual(expected);
    expect(this.resultSnapshot()).toEqual([expected]);
    expect(this.operationSucceeded()).toBe(true);
    expect(this.storedCount()).toBe(2);
    this.assertOtherDefinitionUnchanged();
  }
  thenTheMissingDefinitionShouldNotBeCreated(): void {
    this.thenTheMissingDefinitionShouldBeReported();
  }
  thenOnlyTheSelectedDefinitionShouldBeRemoved(): void {
    expect(this.operationSucceeded()).toBe(true);
    expect(this.storedLevel()).toBeNull();
    expect(this.storedCount()).toBe(1);
    this.assertOtherDefinitionUnchanged();
  }
  thenTheMissingDefinitionShouldNotBeRemoved(): void {
    expect(this.failureCode()).toBe('LEVEL_NOT_FOUND');
    expect(this.operationSucceeded()).toBe(false);
    expect(this.storedCount()).toBe(0);
  }
  private assertOtherDefinitionUnchanged(): void {
    expect(this.storedLevel('sort-001')).toEqual({
      id: 'sort-001',
      gameId: 'hexa-sort',
      order: 1,
      name: { es: 'Sort level', en: 'Sort level' },
    });
  }
}
