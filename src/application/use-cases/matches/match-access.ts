import type { MatchId } from '../../../domain/matches/match-values.js';
import type { Match } from '../../../domain/matches/match.js';
import { DomainError } from '../../../domain/shared/domain-error.js';
import { ErrorCode } from '../../../domain/shared/error-code.js';
import type { UserId } from '../../../domain/user/user-id.js';
import type { IClock } from '../../ports/clock.js';
import type { IMatchRepository } from '../../ports/matches/match-repository.js';

export interface MatchRequest {
  readonly id: MatchId;
  readonly actor: UserId;
}

export interface MatchView {
  readonly match: Match;
  readonly now: Date;
}

type Transition = (current: Match, now: Date) => Match;

// One concurrency boundary for reads and commands. A stale decision is discarded,
// not reapplied: each attempt checks time and authorization against fresh state.
export class MatchAccess {
  constructor(
    private readonly repository: IMatchRepository,
    private readonly clock: IClock,
  ) {}
  async createOnce(candidate: Match): Promise<MatchView> {
    if (await this.repository.create(candidate))
      return { match: candidate, now: this.clock.now() };
    const actor = candidate.players[0].userId;
    const existing = await this.find({ id: candidate.id, actor });
    if (!existing) throw new DomainError(ErrorCode.MatchConflict);
    return existing;
  }

  async list(actor: UserId): Promise<MatchView[]> {
    const matches = await this.repository.listOpen(actor);
    const views = await Promise.all(
      matches.map((match) => this.apply({ id: match.id, actor }, match)),
    );
    return views.filter((view) => !view.match.closed);
  }

  async find(input: MatchRequest): Promise<MatchView | undefined> {
    const current = await this.repository.findFor(input.id, input.actor);
    return current.isPresent() ? this.apply(input, current.get()) : undefined;
  }

  async run(input: MatchRequest, transition?: Transition): Promise<MatchView> {
    const current = await this.repository.findFor(input.id, input.actor);
    if (!current.isPresent()) throw new DomainError(ErrorCode.MatchNotFound);
    return this.apply(input, current.get(), transition);
  }

  private async apply(
    input: MatchRequest,
    initial: Match,
    transition?: Transition,
  ): Promise<MatchView> {
    let current = initial;
    for (let attempt = 0; attempt < 5; attempt++) {
      current.player(input.actor);
      const now = this.clock.now();
      const settled = current.settle(now);
      // Persist deadline closure even when a late command will be rejected.
      if (settled !== current) {
        if (await this.repository.replace(settled, current.revision)) {
          return {
            match: transition ? transition(settled, now) : settled,
            now,
          };
        }
      } else {
        const next = transition ? transition(current, now) : current;
        if (
          next === current ||
          (await this.repository.replace(next, current.revision))
        )
          return { match: next, now };
      }
      const latest = await this.repository.findFor(input.id, input.actor);
      if (!latest.isPresent()) throw new DomainError(ErrorCode.MatchNotFound);
      current = latest.get();
    }
    throw new DomainError(ErrorCode.MatchConflict);
  }
}
