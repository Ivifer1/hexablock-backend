import { randomInt } from 'node:crypto';
import { Module } from '@nestjs/common';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { LevelResponseMapper } from '../../adapters/http/levels/level-response.mapper.js';
import { MatchesController } from '../../adapters/http/matches/matches.controller.js';
import { MatchResponseMapper } from '../../adapters/http/matches/match-response.mapper.js';
import { LevelMapper } from '../../adapters/persistence/mongo/level.mapper.js';
import {
  MATCH_COLLECTION,
  MATCH_MODEL,
  MatchSchema,
  type MatchDocument,
} from '../../adapters/persistence/mongo/matches/match.schema.js';
import { MatchMapper } from '../../adapters/persistence/mongo/matches/match.mapper.js';
import { MongoMatchRepository } from '../../adapters/persistence/mongo/matches/mongo-match.repository.js';
import type { IClock } from '../../application/ports/clock.js';
import type { IFriendshipRepository } from '../../application/ports/friendship-repository.js';
import type { ILevelRepository } from '../../application/ports/level-repository.js';
import { CreateMatch } from '../../application/use-cases/matches/create-match.js';
import { MatchAccess } from '../../application/use-cases/matches/match-access.js';
import {
  AbandonMatch,
  GetMatch,
  ListMatches,
  ReadyMatch,
  ReportMatchScore,
} from '../../application/use-cases/matches/match-actions.js';
import { GameId } from '../../domain/game/game-id.js';
import { MatchSeed } from '../../domain/matches/match-values.js';
import { AuthModule } from '../auth/auth.module.js';
import {
  FriendsModule,
  FRIENDSHIP_REPOSITORY,
} from '../friends/friends.module.js';
import { createLevelSectionBindings } from '../levels/create-level-repository.js';
import { createLevelValidator } from '../levels/create-level-validator.js';
import { LevelsModule, LEVEL_REPOSITORY } from '../levels/levels.module.js';
import { CLOCK } from '../tokens.js';

@Module({
  imports: [
    AuthModule,
    FriendsModule,
    LevelsModule,
    MongooseModule.forFeature([{ name: MATCH_MODEL, schema: MatchSchema }]),
  ],
  controllers: [MatchesController],
  providers: [
    {
      provide: MatchResponseMapper,
      useFactory: () =>
        new MatchResponseMapper(
          new LevelResponseMapper(createLevelSectionBindings()),
        ),
    },
    {
      provide: MatchAccess,
      inject: [getModelToken(MATCH_MODEL), CLOCK],
      useFactory: (model: Model<MatchDocument>, clock: IClock) => {
        const levels = new LevelMapper(
          createLevelValidator(),
          createLevelSectionBindings(),
        );
        const collection = model.db
          .getClient()
          .db(model.db.name)
          .collection<MatchDocument>(MATCH_COLLECTION);
        return new MatchAccess(
          new MongoMatchRepository(collection, new MatchMapper(levels)),
          clock,
        );
      },
    },
    {
      provide: CreateMatch,
      inject: [MatchAccess, FRIENDSHIP_REPOSITORY, LEVEL_REPOSITORY],
      useFactory: (
        access: MatchAccess,
        friends: IFriendshipRepository,
        levels: ILevelRepository,
      ) =>
        new CreateMatch(
          access,
          friends,
          levels,
          { next: () => MatchSeed.of(randomInt(1, 2147483648)) },
          [GameId.of('hexa-sort')],
        ),
    },
    {
      provide: ReadyMatch,
      inject: [MatchAccess, FRIENDSHIP_REPOSITORY],
      useFactory: (access: MatchAccess, friends: IFriendshipRepository) =>
        new ReadyMatch(access, friends),
    },
    ...[ListMatches, GetMatch, ReportMatchScore, AbandonMatch].map(
      (action) => ({
        provide: action,
        inject: [MatchAccess],
        useFactory: (access: MatchAccess) => new action(access),
      }),
    ),
  ],
})
export class MatchesModule {}
