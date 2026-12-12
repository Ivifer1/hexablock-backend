import { FriendshipId } from '../../../domain/friendship/friendship-id.js';
import { DomainError } from '../../../domain/shared/domain-error.js';
import { Username } from '../../../domain/user/username.js';
import { RequestValidationError } from '../request-validation.error.js';

function invalid(field: string, message: string): never {
  throw new RequestValidationError([{ field, message }]);
}

export class FriendsRequestMapper {
  toTargetUsername(body: unknown): Username {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      invalid('body', 'Expected a JSON object with a username field');
    }
    const record = body as Record<string, unknown>;
    if (Object.keys(record).some((key) => key !== 'username')) {
      invalid('body', 'Contains an undocumented field');
    }
    if (typeof record.username !== 'string') {
      invalid('username', 'Expected a valid username string');
    }
    try {
      return Username.of(record.username);
    } catch (error) {
      if (error instanceof DomainError) {
        invalid('username', error.message);
      }
      throw error;
    }
  }

  toFriendshipId(rawId: string): FriendshipId {
    try {
      return FriendshipId.of(rawId);
    } catch (error) {
      if (error instanceof DomainError) {
        invalid('friendshipId', 'Expected a valid friendship ID');
      }
      throw error;
    }
  }
}
