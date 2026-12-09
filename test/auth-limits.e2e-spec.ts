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

describe('UC-001/UC-002 authentication admission', () => {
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
  it('should_bound_total_authentication_without_affecting_other_routes_when_usernames_change', async () => {
    // Given (Arrange)
    const player = await api.whenPlayerIsRegistered();
    const admitted = [];
    for (let index = 0; index < 29; index += 1)
      admitted.push(
        await api.whenAuthenticationIsRequested(
          'login',
          AuthLimitsMother.distinctPlayer(index),
        ),
      );
    // When (Act)
    const blockedLogin = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(99),
    );
    const blockedRegister = await api.whenAuthenticationIsRequested(
      'register',
      AuthLimitsMother.distinctPlayer(100),
    );
    const health = await api.whenPublicHealthIsRead();
    const preflight = await api.whenAuthPreflightIsRequested();
    const me = await api.whenCurrentUserIsRead(player.token);
    const progress = await api.whenProgressIsRead('hexa-relic', player.token);
    api.whenSecondsElapse(60);
    const recovered = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(99),
    );
    // Then (Assert)
    expect(admitted.every((reply) => reply.status === 401)).toBe(true);
    expect(blockedLogin.status).toBe(429);
    expect(blockedRegister.status).toBe(429);
    expect(blockedRegister.body.accessToken).toBeUndefined();
    expect(await api.whenUserRecordsAreCounted()).toBe(1);
    expect(blockedLogin.retryAfter).toBe('60');
    expect([health, preflight, me, progress.status]).toEqual([
      200, 204, 200, 200,
    ]);
    expect(recovered.status).toBe(401);
  });

  it('should_keep_recent_global_attempts_when_only_the_oldest_expires', async () => {
    // Given (Arrange)
    await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(0),
    );
    api.whenSecondsElapse(59);
    for (let index = 1; index < 30; index += 1) {
      await api.whenAuthenticationIsRequested(
        'login',
        AuthLimitsMother.distinctPlayer(index),
      );
    }
    // When (Act)
    const blocked = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(30),
    );
    api.whenSecondsElapse(60);
    const admitted = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(30),
    );
    const stillBlocked = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(31),
    );
    // Then (Assert)
    expect(blocked.status).toBe(429);
    expect(blocked.retryAfter).toBe('1');
    expect(admitted.status).toBe(401);
    expect(stillBlocked.status).toBe(429);
    expect(stillBlocked.retryAfter).toBe('59');
  });
  it.each(['login', 'register'] as const)(
    'should_reject_the_sixth_%s_attempt_when_one_username_exhausts_its_window',
    async (route) => {
      // Given (Arrange)
      const credentials = AuthLimitsMother.credentials();
      const admitted = [];
      for (let index = 0; index < 5; index += 1) {
        admitted.push(
          await api.whenAuthenticationIsRequested(route, credentials),
        );
      }
      // When (Act)
      const blocked = await api.whenAuthenticationIsRequested(
        route,
        credentials,
      );
      api.whenSecondsElapse(60);
      const recovered = await api.whenAuthenticationIsRequested(
        route,
        credentials,
      );
      // Then (Assert)
      expect(admitted.map((reply) => reply.status)).toEqual(
        route === 'login'
          ? [401, 401, 401, 401, 401]
          : [201, 409, 409, 409, 409],
      );
      expect(blocked.status).toBe(429);
      expect(blocked.retryAfter).toBe('60');
      expect(blocked.exposedHeaders).toBe('Retry-After');
      expect(blocked.body).toMatchObject({
        statusCode: 429,
        error: 'Too Many Requests',
        message: 'Too Many Requests',
        path: `/api/v1/auth/${route}`,
      });
      expect(recovered.status).toBe(route === 'login' ? 401 : 409);
    },
  );

  it('should_keep_recent_attempts_when_the_oldest_attempt_expires', async () => {
    // Given (Arrange)
    const credentials = AuthLimitsMother.credentials();
    await api.whenAuthenticationIsRequested('login', credentials);
    api.whenSecondsElapse(59);
    for (let index = 0; index < 4; index += 1)
      await api.whenAuthenticationIsRequested('login', credentials);
    // When (Act)
    const blocked = await api.whenAuthenticationIsRequested(
      'login',
      credentials,
    );
    api.whenSecondsElapse(60);
    const admitted = await api.whenAuthenticationIsRequested(
      'login',
      credentials,
    );
    const stillBlocked = await api.whenAuthenticationIsRequested(
      'login',
      credentials,
    );
    // Then (Assert)
    expect(blocked.status).toBe(429);
    expect(blocked.retryAfter).toBe('1');
    expect(admitted.status).toBe(401);
    expect(stillBlocked.status).toBe(429);
    expect(stillBlocked.retryAfter).toBe('59');
  });

  it('should_keep_username_and_route_quotas_separate_when_another_bucket_is_full', async () => {
    // Given (Arrange)
    const credentials = AuthLimitsMother.credentials();
    for (let index = 0; index < 5; index += 1)
      await api.whenAuthenticationIsRequested('login', credentials);
    // When (Act)
    const blocked = await api.whenAuthenticationIsRequested(
      'login',
      credentials,
    );
    const otherPlayer = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(1),
    );
    const registration = await api.whenAuthenticationIsRequested(
      'register',
      credentials,
    );
    const signedIn = await api.whenAuthenticationIsRequested(
      'login',
      AuthLimitsMother.distinctPlayer(2),
    );
    // Then (Assert)
    expect(blocked.status).toBe(429);
    expect(otherPlayer.status).toBe(401);
    expect(registration.status).toBe(201);
    expect(signedIn.status).toBe(401);
  });
});
