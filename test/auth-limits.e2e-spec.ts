import { AuthLimitsMother } from './support/auth-limits/auth-limits.mother.js';
import { AuthLimitsTestAPI } from './support/auth-limits/auth-limits.test-api.js';

let api: AuthLimitsTestAPI;
beforeEach(async () => {
  api = new AuthLimitsTestAPI();
  await api.whenServerStarts();
});
afterEach(async () => {
  api.whenHashesComplete();
  await api.whenServerStops();
});

describe('UC-001/UC-002 authentication concurrency', () => {
  it('should_hold_concurrency_until_work_finishes_when_time_advances_or_a_request_fails', async () => {
    // Given (Arrange)
    api.givenNextHashFails();
    const failed = await api.whenAuthenticationIsRequested(
      'register',
      AuthLimitsMother.distinctPlayer(0),
    );
    api.givenHashingIsPending();
    const first = api.whenAuthenticationIsRequested(
      'register',
      AuthLimitsMother.distinctPlayer(1),
    );
    const second = api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(2),
    );
    await api.whenTwoHashesArePending();
    api.whenSecondsElapse(61);
    // When (Act)
    const blocked = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(3),
    );
    api.whenHashesComplete();
    const completed = await Promise.all([first, second]);
    api.givenHashingIsPending();
    const nextFirst = api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(4),
    );
    const nextSecond = api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(5),
    );
    await api.whenTwoHashesArePending();
    const blockedAgain = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(6),
    );
    api.whenHashesComplete();
    const nextCompleted = await Promise.all([nextFirst, nextSecond]);
    // Then (Assert)
    expect(blocked.status).toBe(429);
    expect(blocked.retryAfter).toBe('1');
    expect(failed.status).toBe(500);
    expect(failed.body.message).toBe('Internal server error');
    expect(completed.map((reply) => reply.status)).toEqual([201, 401]);
    expect(blockedAgain.status).toBe(429);
    expect(nextCompleted.map((reply) => reply.status)).toEqual([401, 401]);
  });
});
