import type { MatchView } from '../../../application/use-cases/matches/match-access.js';
import type { LevelResponseMapper } from '../levels/level-response.mapper.js';

export class MatchResponseMapper {
  constructor(private readonly levels: LevelResponseMapper) {}
  toResponse({ match, now }: MatchView) {
    const window = match.window.isPresent() ? match.window.get() : null;
    const winner = match.winner();
    const status = match.closed
      ? 'finished'
      : !window
        ? 'waiting'
        : window.hasStarted(now)
          ? 'playing'
          : 'countdown';
    return {
      id: match.id.toString(),
      revision: match.revision.toNumber(),
      serverNow: now.toISOString(),
      level: this.levels.toResponse(match.challenge.level),
      seed: match.challenge.seed.toNumber(),
      startsAt: window
        ? new Date(window.startMilliseconds()).toISOString()
        : null,
      deadlineAt: window
        ? new Date(window.deadlineMilliseconds()).toISOString()
        : null,
      status,
      players: match.players.map((player) => ({
        userId: player.userId.toString(),
        ready: player.ready,
        sequence: player.sequence.toNumber(),
        score: player.score.toNumber(),
        finished: player.finished,
        abandoned: player.abandoned,
        board: player.board.isPresent()
          ? {
              cells: player.board.get().toCells().map((cell) => ({
                key: cell.key,
                tokens: [...cell.tokens],
              })),
            }
          : null,
      })),
      winnerId: winner.isPresent() ? winner.get().toString() : null,
    };
  }
}
