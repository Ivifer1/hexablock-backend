import type { ScoreReport } from '../../../domain/matches/match.js';
import type { UserId } from '../../../domain/user/user-id.js';
import type { IFriendshipRepository } from '../../ports/friendship-repository.js';
import type { IUseCase } from '../../use-case.js';
import { acceptedOpponent } from './create-match.js';
import type { MatchAccess, MatchRequest, MatchView } from './match-access.js';

export class ListMatches implements IUseCase<UserId, MatchView[]> {
  constructor(private readonly access: MatchAccess) {}
  execute(actor: UserId) {
    return this.access.list(actor);
  }
}

export class GetMatch implements IUseCase<MatchRequest, MatchView> {
  constructor(private readonly access: MatchAccess) {}
  execute(input: MatchRequest) {
    return this.access.run(input);
  }
}

export class ReadyMatch implements IUseCase<MatchRequest, MatchView> {
  constructor(
    private readonly access: MatchAccess,
    private readonly friends: IFriendshipRepository,
  ) {}
  async execute(input: MatchRequest) {
    const view = await this.access.run(input);
    const { match } = view;
    if (match.player(input.actor).ready) return view;
    const opponent = await acceptedOpponent(
      this.friends,
      match.friendshipId,
      input.actor,
    );
    match.player(opponent);
    return this.access.run(input, (current, now) =>
      current.ready(input.actor, now),
    );
  }
}

interface ScoreRequest extends MatchRequest {
  readonly report: ScoreReport;
}

export class ReportMatchScore implements IUseCase<ScoreRequest, MatchView> {
  constructor(private readonly access: MatchAccess) {}
  execute(input: ScoreRequest) {
    return this.access.run(input, (match, now) =>
      match.report(input.actor, input.report, now),
    );
  }
}

export class AbandonMatch implements IUseCase<MatchRequest, MatchView> {
  constructor(private readonly access: MatchAccess) {}
  execute(input: MatchRequest) {
    return this.access.run(input, (match, now) =>
      match.abandon(input.actor, now),
    );
  }
}
