import { DomainError } from '../../../src/domain/shared/domain-error.js';

export interface LevelOutcome {
  accepted: boolean;
  code?: string;
}
export function observeLevelAction(action: () => unknown): LevelOutcome {
  try {
    action();
    return { accepted: true };
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    return { accepted: false, code: error.code };
  }
}
