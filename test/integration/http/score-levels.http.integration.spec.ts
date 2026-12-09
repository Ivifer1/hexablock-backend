import { HttpIntegrationMother } from '../../support/integration/http/http-integration.mother.js';
import { HttpIntegrationTestAPI } from '../../support/integration/http/http-integration.test-api.js';

const api = new HttpIntegrationTestAPI();

describe('UC-010 score submission and ranking HTTP boundary', () => {
  beforeAll(async () => api.whenServerStarts());
  beforeEach(async () => {
    await api.whenDatabaseIsCleaned();
    await api.whenLevelFixturesAreStored();
  });
  afterAll(async () => api.whenServerStops());

  it('should_submit_a_score_and_return_its_persisted_best_in_the_ranking', async () => {
    // Arrange
    const username = HttpIntegrationMother.playerName('rank');
    const player = await api.whenPlayerIsRegistered(username);
    const attempt = HttpIntegrationMother.gameScoreAttempt();

    // Act
    const submitted = await api.whenScoreIsSubmitted(attempt, player.token);
    const ranking = await api.whenLeaderboardIsRead('hexa-lines', player.token);
    const stored = await api.whenStoredPersonalBestIsRead(
      'hexa-lines',
      player.id,
    );

    // Assert
    expect(submitted.status).toBe(201);
    expect(submitted.body).toEqual({
      gameId: 'hexa-lines',
      score: 180,
      personalBest: true,
    });
    expect(ranking.status).toBe(200);
    expect(ranking.body).toEqual({
      gameId: 'hexa-lines',
      entries: [
        {
          rank: 1,
          username,
          score: 180,
          achievedAt: '2026-11-25T09:00:00.000Z',
        },
      ],
    });
    expect(stored).toMatchObject({
      gameId: 'hexa-lines',
      levelId: null,
      userId: player.id,
      score: 180,
      achievedAt: new Date('2026-11-25T09:00:00.000Z'),
    });
  });
});

describe('UC-004 public level reads and administrator-only writes', () => {
  beforeAll(async () => api.whenServerStarts());
  beforeEach(async () => {
    await api.whenDatabaseIsCleaned();
    await api.whenLevelFixturesAreStored();
  });
  afterAll(async () => api.whenServerStops());

  it('should_return_a_public_level_without_authentication', async () => {
    // Arrange: the Fit fixture is stored by the HTTP Test API.

    // Act
    const response = await api.whenPublicLevelIsRead('fit-003');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual(HttpIntegrationMother.publicFitLevel());
  });

  it('should_reject_unauthenticated_and_player_level_writes_without_mutation', async () => {
    // Arrange
    const player = await api.whenPlayerIsRegistered(
      HttpIntegrationMother.playerName('writer'),
    );
    const level = HttpIntegrationMother.newFitLevel();
    const before = await api.whenLevelDocumentsAreCounted();

    // Act
    const unauthenticated = await api.whenLevelIsWritten(level);
    const playerWrite = await api.whenLevelIsWritten(level, player.token);

    // Assert
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.body).toMatchObject({
      statusCode: 401,
      message: 'Authentication required',
    });
    expect(playerWrite.status).toBe(403);
    expect(playerWrite.body).toMatchObject({
      statusCode: 403,
      message: 'Administrator role required',
    });
    expect(await api.whenLevelDocumentsAreCounted()).toBe(before);
    expect(await api.whenPublicLevelIsRead('fit-004')).toMatchObject({
      status: 404,
    });
  });
});
