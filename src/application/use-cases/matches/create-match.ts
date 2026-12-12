import type { FriendshipId } from '../../../domain/friendship/friendship-id.js';
import type { GameId } from '../../../domain/game/game-id.js';
import type { LevelId } from '../../../domain/level/level-id.js';
import { Match } from '../../../domain/matches/match.js';
import { DomainError } from '../../../domain/shared/domain-error.js';
import { ErrorCode } from '../../../domain/shared/error-code.js';
import type { UserId } from '../../../domain/user/user-id.js';
import type { IFriendshipRepository } from '../../ports/friendship-repository.js';
import type { ILevelRepository } from '../../ports/level-repository.js';
import type { IMatchSeedSource } from '../../ports/matches/match-repository.js';
import type { IUseCase } from '../../use-case.js';
import type { MatchAccess, MatchRequest, MatchView } from './match-access.js';

interface Invitation extends MatchRequest {
  readonly friendshipId: FriendshipId;
  readonly levelId: LevelId;
}

export async function acceptedOpponent(
  friends: IFriendshipRepository,
  id: FriendshipId,
  actor: UserId,
) {
  const found = await friends.findById(id);
  if (
    !found.isPresent() ||
    found.get().status !== 'accepted' ||
    !found.get().involves(actor)
  ) {
    throw new DomainError(ErrorCode.MatchForbidden);
  }

  return found.get().otherUserId(actor);
}

export class CreateMatch implements IUseCase<Invitation, MatchView> {
  constructor(
    private readonly access: MatchAccess,
    private readonly friends: IFriendshipRepository,
    private readonly levels: Pick<ILevelRepository, 'findById'>,
    private readonly seeds: IMatchSeedSource,
    private readonly eligible: readonly GameId[],
  ) {}
  async execute(input: Invitation): Promise<MatchView> {
    // Replaying an accepted invitation must still work after a level edit or removal.
    const previous = await this.access.find(input);
    if (previous) return this.sameInvitation(input, previous);
    const opponent = await acceptedOpponent(
      this.friends,
      input.friendshipId,
      input.actor,
    );
    const level = await this.levels.findById(input.levelId);
    if (
      !level.isPresent() ||
      !this.eligible.some((game) => game.equals(level.get().gameId))
    )
      throw new DomainError(ErrorCode.LevelNotFound);
    const candidate = Match.open(
      input.id,
      input.friendshipId,
      input.actor,
      opponent,
      { level: level.get(), seed: this.seeds.next() },
    );
    return this.sameInvitation(input, await this.access.createOnce(candidate));
  }

  private sameInvitation(input: Invitation, view: MatchView) {
    const { match } = view;
    if (
      !match.players[0].userId.equals(input.actor) ||
      !match.friendshipId.equals(input.friendshipId) ||
      !match.challenge.level.id.equals(input.levelId)
    ) {
      throw new DomainError(ErrorCode.MatchConflict);
    }
    return view;
  }
}
