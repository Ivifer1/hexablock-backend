import { Module } from '@nestjs/common';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { ProgressController } from '../../adapters/http/progress/progress.controller.js';
import {
  GET_PROGRESS_USE_CASE,
  LIST_PROGRESS_USE_CASE,
  SYNC_PROGRESS_USE_CASE,
} from '../../adapters/http/progress/progress.tokens.js';
import { MongoProgressRepository } from '../../adapters/persistence/mongo/mongo-progress.repository.js';
import {
  PROGRESS_MODEL,
  type ProgressDocument,
  ProgressSchema,
} from '../../adapters/persistence/mongo/progress.schema.js';
import { SystemClock } from '../../adapters/system/system-clock.js';
import type { IClock } from '../../application/ports/clock.js';
import type { IProgressRepository } from '../../application/ports/progress-repository.js';
import { GetProgressUseCase } from '../../application/use-cases/get-progress.use-case.js';
import { ListProgressUseCase } from '../../application/use-cases/list-progress.use-case.js';
import { SyncProgressUseCase } from '../../application/use-cases/sync-progress.use-case.js';
import { AuthModule } from '../auth/auth.module.js';
import { CLOCK, PROGRESS_REPOSITORY } from '../tokens.js';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([{ name: PROGRESS_MODEL, schema: ProgressSchema }]),
  ],
  controllers: [ProgressController],
  providers: [
    { provide: CLOCK, useFactory: () => new SystemClock() },
    {
      provide: PROGRESS_REPOSITORY,
      useFactory: (model: Model<ProgressDocument>) =>
        new MongoProgressRepository(model),
      inject: [getModelToken(PROGRESS_MODEL)],
    },
    {
      provide: LIST_PROGRESS_USE_CASE,
      useFactory: (repo: IProgressRepository) => new ListProgressUseCase(repo),
      inject: [PROGRESS_REPOSITORY],
    },
    {
      provide: GET_PROGRESS_USE_CASE,
      useFactory: (repo: IProgressRepository, clock: IClock) =>
        new GetProgressUseCase(repo, clock),
      inject: [PROGRESS_REPOSITORY, CLOCK],
    },
    {
      provide: SYNC_PROGRESS_USE_CASE,
      useFactory: (repo: IProgressRepository, clock: IClock) =>
        new SyncProgressUseCase(repo, clock),
      inject: [PROGRESS_REPOSITORY, CLOCK],
    },
  ],
})
export class ProgressModule {}
