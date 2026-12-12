import { parseUsernameQuery } from '../../src/adapters/http/auth/credentials.request.js';
import { RequestValidationError } from '../../src/adapters/http/request-validation.error.js';
import { CheckUsernameAvailabilityUseCase } from '../../src/application/use-cases/check-username-availability.use-case.js';
import { PasswordHash } from '../../src/domain/user/password-hash.js';
import { User } from '../../src/domain/user/user.js';
import { Username } from '../../src/domain/user/username.js';
import { InMemoryUserRepository } from '../support/fakes.js';

describe('CheckUsernameAvailabilityUseCase', () => {
  let users: InMemoryUserRepository;
  let checkAvailability: CheckUsernameAvailabilityUseCase;

  beforeEach(async () => {
    users = new InMemoryUserRepository();
    const existing = User.create(
      users.nextId(),
      Username.of('jugador_01'),
      PasswordHash.of('hashed:correct-horse'),
      new Date('2026-11-12T12:00:00.000Z'),
    );
    await users.save(existing);
    checkAvailability = new CheckUsernameAvailabilityUseCase(users);
  });

  it('should_return_available_true_when_username_does_not_exist', async () => {
    const result = await checkAvailability.execute({
      username: Username.of('nuevo_jugador'),
    });

    expect(result).toEqual({
      username: 'nuevo_jugador',
      available: true,
    });
  });

  it('should_return_available_false_when_username_already_exists', async () => {
    const result = await checkAvailability.execute({
      username: Username.of('jugador_01'),
    });

    expect(result).toEqual({
      username: 'jugador_01',
      available: false,
    });
  });

  it('should_validate_username_query_parameter_at_http_edge', () => {
    expect(parseUsernameQuery('jugador_01').toString()).toBe('jugador_01');
    expect(() => parseUsernameQuery(undefined)).toThrow(RequestValidationError);
    expect(() => parseUsernameQuery('ab')).toThrow(RequestValidationError);
    expect(() => parseUsernameQuery('Mayusculas!')).toThrow(
      RequestValidationError,
    );
  });
});
