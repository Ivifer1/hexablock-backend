import { expect } from 'vitest';
import type { IClock } from '../../../src/application/ports/clock.js';
import type { IPasswordHasher } from '../../../src/application/ports/password-hasher.js';
import type {
  AccessToken,
  ITokenIssuer,
} from '../../../src/application/ports/token-issuer.js';
import type { IUserRepository } from '../../../src/application/ports/user-repository.js';
import type { AuthResult } from '../../../src/application/use-cases/auth.models.js';
import { GetCurrentUserUseCase } from '../../../src/application/use-cases/get-current-user.use-case.js';
import { LoginUseCase } from '../../../src/application/use-cases/login.use-case.js';
import { RegisterUseCase } from '../../../src/application/use-cases/register.use-case.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import type { Password } from '../../../src/domain/user/password.js';
import { PasswordHash } from '../../../src/domain/user/password-hash.js';
import type { Role } from '../../../src/domain/user/role.js';
import type { User } from '../../../src/domain/user/user.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import type { Username } from '../../../src/domain/user/username.js';
import { AuthMother, type AuthCredentialsFixture } from './auth.mother.js';

class InMemoryUserRepository implements IUserRepository {
  private readonly byId = new Map<string, User>();
  private sequence = 1;
  rejectSaveAsDuplicate = false;

  nextId(): UserId {
    const id = UserId.of(`user-${this.sequence}`);
    this.sequence += 1;
    return id;
  }

  seed(user: User): void {
    this.byId.set(user.id.toString(), user);
  }

  findById(id: UserId): Promise<Optional<User>> {
    const found = this.byId.get(id.toString());
    return Promise.resolve(found ? Optional.of(found) : Optional.empty());
  }

  findByUsername(username: Username): Promise<Optional<User>> {
    for (const user of this.byId.values()) {
      if (user.username.equals(username)) {
        return Promise.resolve(Optional.of(user));
      }
    }
    return Promise.resolve(Optional.empty());
  }

  save(user: User): Promise<void> {
    if (this.rejectSaveAsDuplicate) {
      return Promise.reject(new DomainError(ErrorCode.UsernameTaken));
    }
    this.byId.set(user.id.toString(), user);
    return Promise.resolve();
  }

  count(): number {
    return this.byId.size;
  }
}

class DeterministicPasswordHasher implements IPasswordHasher {
  hashCalls = 0;

  hash(password: Password): Promise<PasswordHash> {
    this.hashCalls += 1;
    return Promise.resolve(PasswordHash.of(`hashed:${password.toString()}`));
  }

  verify(password: Password, hash: PasswordHash): Promise<boolean> {
    return Promise.resolve(hash.toString() === `hashed:${password.toString()}`);
  }
}

class FixedClock implements IClock {
  constructor(private readonly instant: Date) {}

  now(): Date {
    return new Date(this.instant.getTime());
  }
}

class DeterministicTokenIssuer implements ITokenIssuer {
  readonly issuedForIds: string[] = [];

  issueFor(user: User): Promise<AccessToken> {
    this.issuedForIds.push(user.id.toString());
    return Promise.resolve({
      token: `jwt:${user.id.toString()}:${user.role}`,
      expiresInSeconds: 3600,
    });
  }
}

export class AuthTestAPI {
  private readonly users = new InMemoryUserRepository();
  private readonly hasher = new DeterministicPasswordHasher();
  private readonly clock = new FixedClock(AuthMother.registrationTime());
  private readonly tokens = new DeterministicTokenIssuer();

  private credentials: AuthCredentialsFixture = AuthMother.credentials();
  private requestedUserId: UserId = UserId.of('user-1');
  private authResult: AuthResult | undefined;
  private currentUser: User | undefined;
  private failure: DomainError | undefined;

  givenRegisteredUser(
    id: string,
    username: string,
    password: string,
    role?: Role,
  ): this {
    this.users.seed(AuthMother.registeredUser(id, username, password, role));
    return this;
  }

  givenCredentials(username: string, password: string): this {
    this.credentials = AuthMother.credentials(username, password);
    return this;
  }

  givenConcurrentDuplicateOnSave(): this {
    this.users.rejectSaveAsDuplicate = true;
    return this;
  }

  givenAuthenticatedUserId(userId: string): this {
    this.requestedUserId = UserId.of(userId);
    return this;
  }

  async whenUserRegisters(): Promise<this> {
    this.resetOutcome();
    const useCase = new RegisterUseCase(
      this.users,
      this.hasher,
      this.clock,
      this.tokens,
    );
    try {
      this.authResult = await useCase.execute(this.credentials);
    } catch (error) {
      this.captureDomainError(error);
    }
    return this;
  }

  async whenUserLogsIn(): Promise<this> {
    this.resetOutcome();
    const useCase = new LoginUseCase(this.users, this.hasher, this.tokens);
    try {
      this.authResult = await useCase.execute(this.credentials);
    } catch (error) {
      this.captureDomainError(error);
    }
    return this;
  }

  async whenCurrentUserIsLoaded(): Promise<this> {
    this.resetOutcome();
    const useCase = new GetCurrentUserUseCase(this.users);
    try {
      this.currentUser = await useCase.execute({
        userId: this.requestedUserId,
      });
    } catch (error) {
      this.captureDomainError(error);
    }
    return this;
  }

  thenAuthShouldSucceedFor(
    expectedUsername: string,
    expectedRole: string,
  ): this {
    expect(this.failure).toBeUndefined();
    expect(this.authResult).toBeDefined();
    expect(this.authResult?.user.username.toString()).toBe(expectedUsername);
    expect(this.authResult?.user.role).toBe(expectedRole);
    expect(this.authResult?.accessToken.token).toBe(
      `jwt:${this.authResult?.user.id.toString()}:${expectedRole}`,
    );
    expect(this.authResult?.accessToken.expiresInSeconds).toBe(3600);
    return this;
  }

  thenStoredUserCountShouldBe(expected: number): this {
    expect(this.users.count()).toBe(expected);
    return this;
  }

  thenStoredPasswordHashShouldBe(expectedHash: string): this {
    expect(this.authResult?.user.passwordHash.toString()).toBe(expectedHash);
    return this;
  }

  thenNoTokenShouldBeIssued(): this {
    expect(this.tokens.issuedForIds).toEqual([]);
    return this;
  }

  thenConstantTimeHashShouldHaveRun(): this {
    expect(this.hasher.hashCalls).toBe(1);
    return this;
  }

  thenCurrentUserShouldBe(
    expectedId: string,
    expectedUsername: string,
    expectedRole: string,
  ): this {
    expect(this.failure).toBeUndefined();
    expect(this.currentUser).toBeDefined();
    expect(this.currentUser?.id.toString()).toBe(expectedId);
    expect(this.currentUser?.username.toString()).toBe(expectedUsername);
    expect(this.currentUser?.role).toBe(expectedRole);
    return this;
  }

  thenErrorCodeShouldBe(expected: ErrorCode): this {
    expect(this.authResult).toBeUndefined();
    expect(this.currentUser).toBeUndefined();
    expect(this.failure).toBeInstanceOf(DomainError);
    expect(this.failure?.code).toBe(expected);
    return this;
  }

  private resetOutcome(): void {
    this.authResult = undefined;
    this.currentUser = undefined;
    this.failure = undefined;
  }

  private captureDomainError(error: unknown): void {
    if (!(error instanceof DomainError)) throw error;
    this.failure = error;
  }
}
