import { DomainError } from '../shared/domain-error.js';
import { ErrorCode } from '../shared/error-code.js';
import type { UserId } from '../user/user-id.js';
import type { FriendshipId } from './friendship-id.js';

export type FriendshipStatus = 'pending' | 'accepted';

export interface FriendshipProps {
  readonly id: FriendshipId;
  readonly requesterId: UserId;
  readonly addresseeId: UserId;
  readonly status: FriendshipStatus;
  readonly createdAt: Date;
  readonly acceptedAt: Date | null;
}

export class Friendship {
  readonly id: FriendshipId;
  readonly requesterId: UserId;
  readonly addresseeId: UserId;
  readonly status: FriendshipStatus;
  readonly createdAt: Date;
  readonly acceptedAt: Date | null;

  private constructor(props: FriendshipProps) {
    if (props.requesterId.equals(props.addresseeId)) {
      throw new DomainError(ErrorCode.SelfFriendshipNotAllowed);
    }
    this.id = props.id;
    this.requesterId = props.requesterId;
    this.addresseeId = props.addresseeId;
    this.status = props.status;
    this.createdAt = new Date(props.createdAt.getTime());
    this.acceptedAt = props.acceptedAt
      ? new Date(props.acceptedAt.getTime())
      : null;
  }

  static request(input: {
    readonly id: FriendshipId;
    readonly requesterId: UserId;
    readonly addresseeId: UserId;
    readonly now: Date;
  }): Friendship {
    return new Friendship({
      id: input.id,
      requesterId: input.requesterId,
      addresseeId: input.addresseeId,
      status: 'pending',
      createdAt: input.now,
      acceptedAt: null,
    });
  }

  static reconstitute(props: FriendshipProps): Friendship {
    return new Friendship(props);
  }

  accept(now: Date): Friendship {
    if (this.status === 'accepted') {
      throw new DomainError(ErrorCode.FriendshipAlreadyAccepted);
    }
    return new Friendship({
      id: this.id,
      requesterId: this.requesterId,
      addresseeId: this.addresseeId,
      status: 'accepted',
      createdAt: this.createdAt,
      acceptedAt: now,
    });
  }

  involves(userId: UserId): boolean {
    return this.requesterId.equals(userId) || this.addresseeId.equals(userId);
  }

  isAddressee(userId: UserId): boolean {
    return this.addresseeId.equals(userId);
  }

  otherUserId(userId: UserId): UserId {
    if (this.requesterId.equals(userId)) {
      return this.addresseeId;
    }
    if (this.addresseeId.equals(userId)) {
      return this.requesterId;
    }
    throw new DomainError(ErrorCode.FriendshipActionForbidden);
  }
}
