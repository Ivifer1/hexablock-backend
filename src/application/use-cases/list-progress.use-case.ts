import { UserId } from '../../domain/user/user-id.js';
import type { IProgressRepository } from '../ports/progress-repository.js';
import type { IUseCase } from '../use-case.js';
import { type ProgressDto, toProgressDto } from './progress.models.js';

export class ListProgressUseCase implements IUseCase<string, readonly ProgressDto[]> {
  constructor(private readonly repository: IProgressRepository) {}

  async execute(rawUserId: string): Promise<readonly ProgressDto[]> {
    const userId = UserId.of(rawUserId);
    const items = await this.repository.listByUser(userId);
    return items.map(toProgressDto);
  }
}
