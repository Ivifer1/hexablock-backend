import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../../../application/ports/token-issuer.js';
import { UserId } from '../../../domain/user/user-id.js';
import { ListFriendsUseCase } from '../../../application/use-cases/list-friends.use-case.js';
import { RemoveFriendUseCase } from '../../../application/use-cases/remove-friend.use-case.js';
import { RespondFriendInvitationUseCase } from '../../../application/use-cases/respond-friend-invitation.use-case.js';
import {
  SendFriendInvitationUseCase,
  type FriendSummary,
} from '../../../application/use-cases/send-friend-invitation.use-case.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ApiHttpError, jwtSchemeName } from '../openapi.schemas.js';
import { FriendsRequestMapper } from './friends-request.mapper.js';

const FRIEND_SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    friendshipId: { type: 'string', example: '665f1a2b3c4d5e6f7a8b9c0d' },
    username: { type: 'string', example: 'player_two' },
    status: { type: 'string', enum: ['PENDING', 'ACCEPTED'] },
    createdAt: { type: 'string', format: 'date-time' },
    acceptedAt: { type: 'string', format: 'date-time', nullable: true },
  },
};

function serializeSummary(summary: FriendSummary) {
  return {
    friendshipId: summary.friendshipId.toString(),
    username: summary.username.toString(),
    status: summary.status,
    createdAt: summary.createdAt.toISOString(),
    acceptedAt: summary.acceptedAt ? summary.acceptedAt.toISOString() : null,
  };
}

@ApiTags('Friends')
@ApiBearerAuth(jwtSchemeName)
@ApiHttpError(401, 'Missing, invalid or expired token.')
@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(
    @Inject(ListFriendsUseCase)
    private readonly listFriends: ListFriendsUseCase,
    @Inject(SendFriendInvitationUseCase)
    private readonly sendInvitation: SendFriendInvitationUseCase,
    @Inject(RespondFriendInvitationUseCase)
    private readonly respondInvitation: RespondFriendInvitationUseCase,
    @Inject(RemoveFriendUseCase)
    private readonly removeFriend: RemoveFriendUseCase,
    @Inject(FriendsRequestMapper)
    private readonly mapper: FriendsRequestMapper,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List accepted friends and pending friend invitations',
  })
  @ApiOkResponse({
    description: 'Friends and pending incoming/outgoing invitations.',
    schema: {
      type: 'object',
      properties: {
        friends: { type: 'array', items: FRIEND_SUMMARY_SCHEMA },
        incomingRequests: { type: 'array', items: FRIEND_SUMMARY_SCHEMA },
        outgoingRequests: { type: 'array', items: FRIEND_SUMMARY_SCHEMA },
      },
    },
  })
  async list(@CurrentUser() user: AuthUser) {
    const overview = await this.listFriends.execute({
      userId: UserId.of(user.id),
    });
    return {
      friends: overview.friends.map(serializeSummary),
      incomingRequests: overview.incomingRequests.map(serializeSummary),
      outgoingRequests: overview.outgoingRequests.map(serializeSummary),
    };
  }

  @Post('invitations')
  @ApiOperation({ summary: 'Send a friend invitation by username' })
  @ApiBody({
    description: 'Username of the player to invite.',
    schema: {
      type: 'object',
      required: ['username'],
      properties: {
        username: { type: 'string', example: 'player_two' },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Pending friend invitation created.',
    schema: FRIEND_SUMMARY_SCHEMA,
  })
  @ApiHttpError(400, 'Invalid username or self-invitation.')
  @ApiHttpError(404, 'Target user not found.')
  @ApiHttpError(409, 'Friendship or invitation already exists.')
  async invite(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const targetUsername = this.mapper.toTargetUsername(body);
    const created = await this.sendInvitation.execute({
      requesterId: UserId.of(user.id),
      targetUsername,
    });
    return serializeSummary(created);
  }

  @Post('invitations/:friendshipId/accept')
  @HttpCode(200)
  @ApiOperation({ summary: 'Accept a pending incoming friend invitation' })
  @ApiParam({ name: 'friendshipId', required: true, type: String })
  @ApiOkResponse({
    description: 'Invitation accepted.',
    schema: {
      type: 'object',
      properties: {
        friendshipId: { type: 'string' },
        status: { type: 'string', enum: ['ACCEPTED'] },
        acceptedAt: { type: 'string', format: 'date-time', nullable: true },
      },
    },
  })
  @ApiHttpError(403, 'Only the invited player can accept.')
  @ApiHttpError(404, 'Invitation not found.')
  @ApiHttpError(409, 'Invitation already accepted.')
  async accept(
    @CurrentUser() user: AuthUser,
    @Param('friendshipId') rawId: string,
  ) {
    const friendshipId = this.mapper.toFriendshipId(rawId);
    const accepted = await this.respondInvitation.execute({
      actorId: UserId.of(user.id),
      friendshipId,
      decision: 'accept',
    });
    return {
      friendshipId: accepted?.id.toString(),
      status: accepted?.status,
      acceptedAt: accepted?.acceptedAt?.toISOString() ?? null,
    };
  }

  @Post('invitations/:friendshipId/decline')
  @HttpCode(204)
  @ApiOperation({ summary: 'Decline a pending incoming friend invitation' })
  @ApiParam({ name: 'friendshipId', required: true, type: String })
  @ApiNoContentResponse({ description: 'Invitation declined.' })
  @ApiHttpError(403, 'Only the invited player can decline.')
  @ApiHttpError(404, 'Invitation not found.')
  async decline(
    @CurrentUser() user: AuthUser,
    @Param('friendshipId') rawId: string,
  ): Promise<void> {
    const friendshipId = this.mapper.toFriendshipId(rawId);
    await this.respondInvitation.execute({
      actorId: UserId.of(user.id),
      friendshipId,
      decision: 'decline',
    });
  }

  @Delete(':friendshipId')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Remove an accepted friend or cancel an outgoing invitation',
  })
  @ApiParam({ name: 'friendshipId', required: true, type: String })
  @ApiNoContentResponse({ description: 'Friendship removed.' })
  @ApiHttpError(403, 'Not a participant in this friendship.')
  @ApiHttpError(404, 'Friendship not found.')
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('friendshipId') rawId: string,
  ): Promise<void> {
    const friendshipId = this.mapper.toFriendshipId(rawId);
    await this.removeFriend.execute({
      actorId: UserId.of(user.id),
      friendshipId,
    });
  }
}
