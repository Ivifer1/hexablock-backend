import { Username } from '../../domain/user/username.js';
import { IUserRepository } from '../ports/user-repository.js';
import { IUseCase } from '../use-case.js';

export interface CheckUsernameAvailabilityInput {
  readonly username: Username;
}

export interface UsernameAvailability {
  readonly username: string;
  readonly available: boolean;
}

// Checks whether a valid username is free to register without exposing user details.
export class CheckUsernameAvailabilityUseCase
  implements IUseCase<CheckUsernameAvailabilityInput, UsernameAvailability>
{
  constructor(private readonly users: IUserRepository) {}

  async execute(
    input: CheckUsernameAvailabilityInput,
  ): Promise<UsernameAvailability> {
    const existing = await this.users.findByUsername(input.username);
    return {
      username: input.username.toString(),
      available: !existing.isPresent(),
    };
  }
}
