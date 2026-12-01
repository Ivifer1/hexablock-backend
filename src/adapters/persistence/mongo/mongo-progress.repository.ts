import type { Model } from 'mongoose';
import type { IProgressRepository } from '../../../application/ports/progress-repository.js';
import type { GameId } from '../../../domain/game/game-id.js';
import type { GameProgress } from '../../../domain/progress/progress.js';
import { Optional } from '../../../domain/shared/optional.js';
import type { UserId } from '../../../domain/user/user-id.js';
import { ProgressMapper, progressDocumentId } from './progress.mapper.js';
import type { ProgressDocument } from './progress.schema.js';

export class MongoProgressRepository implements IProgressRepository {
  private readonly mapper = new ProgressMapper();

  constructor(private readonly model: Model<ProgressDocument>) {}

  async listByUser(userId: UserId): Promise<readonly GameProgress[]> {
    const docs = await this.model
      .find({ userId: userId.toString() })
      .sort({ gameId: 1 })
      .lean<ProgressDocument[]>()
      .exec();
    return docs.map((doc) => this.mapper.toDomain(doc));
  }

  async findByUserAndGame(
    userId: UserId,
    gameId: GameId,
  ): Promise<Optional<GameProgress>> {
    const doc = await this.model
      .findById(progressDocumentId(userId, gameId))
      .lean<ProgressDocument | null>()
      .exec();
    return doc ? Optional.of(this.mapper.toDomain(doc)) : Optional.empty();
  }

  async save(progress: GameProgress): Promise<void> {
    const doc = this.mapper.toDocument(progress);
    await this.model
      .replaceOne({ _id: doc._id }, doc, { upsert: true })
      .exec();
  }
}
