import { DomainError } from '../shared/domain-error.js';
import { ErrorCode } from '../shared/error-code.js';

export class FriendshipId {
  private constructor(private readonly value: string) {}

  static of(raw: string): FriendshipId {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      throw new DomainError(ErrorCode.InvalidFriendshipId);
    }
    return new FriendshipId(trimmed);
  }

  equals(other: FriendshipId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
