import type { mongo } from 'mongoose';
import type { IMatchRepository } from '../../../../application/ports/matches/match-repository.js';
import type {
  MatchId,
  MatchRevision,
} from '../../../../domain/matches/match-values.js';
import type { Match } from '../../../../domain/matches/match.js';
import { Optional } from '../../../../domain/shared/optional.js';
import type { UserId } from '../../../../domain/user/user-id.js';
import type { MatchMapper } from './match.mapper.js';
import type { MatchDocument } from './match.schema.js';

export class MongoMatchRepository implements IMatchRepository {
  constructor(
    private readonly matches: mongo.Collection<MatchDocument>,
    private readonly mapper: MatchMapper,
  ) {}
  async findFor(id: MatchId, actor: UserId): Promise<Optional<Match>> {
    const document = await this.matches.findOne({
      _id: id.toString(),
      'players.userId': actor.toString(),
    });
    return document
      ? Optional.of(this.mapper.toDomain(document))
      : Optional.empty();
  }

  async listOpen(actor: UserId) {
    const documents = await this.matches
      .find({ 'players.userId': actor.toString(), closed: false })
      .toArray();
    return documents.map((document) => this.mapper.toDomain(document));
  }

  async create(match: Match) {
    try {
      await this.matches.insertOne(this.mapper.toDocument(match));
      return true;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      )
        return false;
      throw error;
    }
  }

  async replace(match: Match, expected: MatchRevision) {
    const result = await this.matches.replaceOne(
      {
        _id: match.id.toString(),
        revision: expected.toNumber(),
        closed: false,
      },
      this.mapper.toDocument(match),
    );
    return result.matchedCount === 1;
  }
}
