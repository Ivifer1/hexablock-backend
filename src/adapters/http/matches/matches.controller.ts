import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../../../application/ports/token-issuer.js';
import { CreateMatch } from '../../../application/use-cases/matches/create-match.js';
import {
  AbandonMatch,
  GetMatch,
  ListMatches,
  ReadyMatch,
  ReportMatchScore,
} from '../../../application/use-cases/matches/match-actions.js';
import { UserId } from '../../../domain/user/user-id.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ApiHttpError, jwtSchemeName } from '../openapi.schemas.js';
import {
  emptyAction,
  invitation,
  matchRequest,
  report,
} from './match-request.mapper.js';
import { MatchResponseMapper } from './match-response.mapper.js';
import {
  matchInvitation,
  matchList,
  matchReport,
  matchSchema,
} from './match.openapi.js';

@ApiTags('Matches')
@ApiBearerAuth(jwtSchemeName)
@ApiHttpError(400, 'Invalid match ID or payload.')
@ApiHttpError(401, 'Missing, invalid or expired token.')
@ApiHttpError(404, 'Match is missing or not visible, or level is unavailable.')
@ApiHttpError(409, 'Conflicting invitation, sequence or match transition.')
@ApiHttpError(500, 'Unexpected server error.')
@Controller('matches')
@UseGuards(JwtAuthGuard)
export class MatchesController {
  constructor(
    @Inject(CreateMatch) private readonly createMatch: CreateMatch,
    @Inject(ListMatches) private readonly listMatches: ListMatches,
    @Inject(GetMatch) private readonly getMatch: GetMatch,
    @Inject(ReadyMatch) private readonly readyMatch: ReadyMatch,
    @Inject(ReportMatchScore) private readonly submit: ReportMatchScore,
    @Inject(AbandonMatch) private readonly abandonMatch: AbandonMatch,
    @Inject(MatchResponseMapper) private readonly output: MatchResponseMapper,
  ) {}
  @Post()
  @ApiOperation({ summary: 'Invite an accepted friend to a shared challenge' })
  @ApiBody({ schema: matchInvitation })
  @ApiCreatedResponse({ schema: matchSchema })
  @ApiHttpError(403, 'An accepted friendship is required.')
  async create(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.output.toResponse(
      await this.createMatch.execute(invitation(user.id, body)),
    );
  }
  @Get()
  @ApiOperation({ summary: 'List my invitations and active matches' })
  @ApiOkResponse({ schema: matchList })
  async list(@CurrentUser() user: AuthUser) {
    const matches = await this.listMatches.execute(UserId.of(user.id));
    return { matches: matches.map((match) => this.output.toResponse(match)) };
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Poll or rejoin a match without resetting its clock',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ schema: matchSchema })
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.output.toResponse(
      await this.getMatch.execute(matchRequest(user.id, id)),
    );
  }
  @Put(':id/ready')
  @ApiOperation({
    summary: 'Accept and mark ready; schedule once both are ready',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ schema: matchSchema })
  @ApiHttpError(403, 'An accepted friendship is required.')
  async ready(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    emptyAction(body);
    return this.output.toResponse(
      await this.readyMatch.execute(matchRequest(user.id, id)),
    );
  }
  @Put(':id/score')
  @ApiOperation({
    summary: 'Report my latest total or signal a loss when out of moves',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({ schema: matchReport })
  @ApiOkResponse({ schema: matchSchema })
  async score(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.output.toResponse(
      await this.submit.execute({
        ...matchRequest(user.id, id),
        report: report(body),
      }),
    );
  }
  @Put(':id/abandon')
  @ApiOperation({ summary: 'Forfeit the match to the other participant' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ schema: matchSchema })
  async abandon(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    emptyAction(body);
    return this.output.toResponse(
      await this.abandonMatch.execute(matchRequest(user.id, id)),
    );
  }
}
