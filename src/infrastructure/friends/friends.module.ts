import { Module } from '@nestjs/common';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { FriendsRequestMapper } from '../../adapters/http/friends/friends-request.mapper.js';
import { FriendsController } from '../../adapters/http/friends/friends.controller.js';
import {
  FRIENDSHIP_COLLECTION,
  FRIENDSHIP_MODEL,
  FriendshipSchema,
  type FriendshipDocument,
} from '../../adapters/persistence/mongo/friendship.schema.js';
import { MongoFriendshipRepository } from '../../adapters/persistence/mongo/mongo-friendship.repository.js';
import type { IClock } from '../../application/ports/clock.js';
import type { IFriendshipRepository } from '../../application/ports/friendship-repository.js';
import type { IUserRepository } from '../../application/ports/user-repository.js';
import { ListFriendsUseCase } from '../../application/use-cases/list-friends.use-case.js';
import { RemoveFriendUseCase } from '../../application/use-cases/remove-friend.use-case.js';
import { RespondFriendInvitationUseCase } from '../../application/use-cases/respond-friend-invitation.use-case.js';
import { SendFriendInvitationUseCase } from '../../application/use-cases/send-friend-invitation.use-case.js';
import { AuthModule } from '../auth/auth.module.js';
import { CLOCK, USER_REPOSITORY } from '../tokens.js';

export const FRIENDSHIP_REPOSITORY = Symbol('IFriendshipRepository');

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: FRIENDSHIP_MODEL, schema: FriendshipSchema },
    ]),
  ],
  controllers: [FriendsController],
  providers: [
    FriendsRequestMapper,
    {
      provide: FRIENDSHIP_REPOSITORY,
      useFactory: (model: Model<FriendshipDocument>): IFriendshipRepository =>
        new MongoFriendshipRepository(
          model.db
            .getClient()
            .db(model.db.name)
            .collection<FriendshipDocument>(FRIENDSHIP_COLLECTION),
        ),
      inject: [getModelToken(FRIENDSHIP_MODEL)],
    },
    {
      provide: SendFriendInvitationUseCase,
      useFactory: (
        users: IUserRepository,
        friendships: IFriendshipRepository,
        clock: IClock,
      ) => new SendFriendInvitationUseCase(users, friendships, clock),
      inject: [USER_REPOSITORY, FRIENDSHIP_REPOSITORY, CLOCK],
    },
    {
      provide: RespondFriendInvitationUseCase,
      useFactory: (friendships: IFriendshipRepository, clock: IClock) =>
        new RespondFriendInvitationUseCase(friendships, clock),
      inject: [FRIENDSHIP_REPOSITORY, CLOCK],
    },
    {
      provide: ListFriendsUseCase,
      useFactory: (
        friendships: IFriendshipRepository,
        users: IUserRepository,
      ) => new ListFriendsUseCase(friendships, users),
      inject: [FRIENDSHIP_REPOSITORY, USER_REPOSITORY],
    },
    {
      provide: RemoveFriendUseCase,
      useFactory: (friendships: IFriendshipRepository) =>
        new RemoveFriendUseCase(friendships),
      inject: [FRIENDSHIP_REPOSITORY],
    },
  ],
  exports: [FRIENDSHIP_REPOSITORY],
})
export class FriendsModule {}
