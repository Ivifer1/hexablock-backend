import { Password } from '../../../src/domain/user/password.js';
import { PasswordHash } from '../../../src/domain/user/password-hash.js';
import { Role } from '../../../src/domain/user/role.js';
import { User } from '../../../src/domain/user/user.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import { Username } from '../../../src/domain/user/username.js';

export interface AuthCredentialsFixture {
  readonly username: Username;
  readonly password: Password;
}

export class AuthMother {
  static registrationTime(): Date {
    return new Date('2026-12-01T10:00:00.000Z');
  }

  static credentials(
    username = 'player_one',
    password = 'strong_password_1',
  ): AuthCredentialsFixture {
    return {
      username: Username.of(username),
      password: Password.of(password),
    };
  }

  static hashFor(rawPassword: string): PasswordHash {
    return PasswordHash.of(`hashed:${rawPassword}`);
  }

  static registeredUser(
    id = 'user-1',
    username = 'player_one',
    rawPassword = 'strong_password_1',
    role: Role = Role.Player,
  ): User {
    return User.restore(
      UserId.of(id),
      Username.of(username),
      AuthMother.hashFor(rawPassword),
      role,
      AuthMother.registrationTime(),
    );
  }
}
