import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../../../application/ports/token-issuer.js';
import type { IUseCase } from '../../../application/use-case.js';
import type {
  GetProgressInput,
  ProgressDto,
  SyncProgressInput,
} from '../../../application/use-cases/progress.models.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  GET_PROGRESS_USE_CASE,
  LIST_PROGRESS_USE_CASE,
  SYNC_PROGRESS_USE_CASE,
} from './progress.tokens.js';
import {
  parseGameIdParam,
  parseSyncProgressBody,
} from './sync-progress.request.js';

@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(
    @Inject(LIST_PROGRESS_USE_CASE)
    private readonly listProgress: IUseCase<string, readonly ProgressDto[]>,
    @Inject(GET_PROGRESS_USE_CASE)
    private readonly getProgress: IUseCase<GetProgressInput, ProgressDto>,
    @Inject(SYNC_PROGRESS_USE_CASE)
    private readonly syncProgress: IUseCase<SyncProgressInput, ProgressDto>,
  ) {}

  @Get()
  async list(
    @CurrentUser() user: AuthUser,
  ): Promise<{ readonly items: readonly ProgressDto[] }> {
    const items = await this.listProgress.execute(user.id);
    return { items };
  }

  @Get(':gameId')
  async getOne(
    @CurrentUser() user: AuthUser,
    @Param('gameId') rawGameId: string,
  ): Promise<ProgressDto> {
    const gameId = parseGameIdParam(rawGameId);
    return this.getProgress.execute({ userId: user.id, gameId });
  }

  @Put(':gameId')
  async sync(
    @CurrentUser() user: AuthUser,
    @Param('gameId') rawGameId: string,
    @Body() body: unknown,
  ): Promise<ProgressDto> {
    const gameId = parseGameIdParam(rawGameId);
    const parsed = parseSyncProgressBody(body);
    return this.syncProgress.execute({
      userId: user.id,
      gameId,
      bestScore: parsed.bestScore,
      levels: parsed.levels,
    });
  }
}
