import { HttpIntegrationMother } from '../../support/integration/http/http-integration.mother.js';
import { HttpIntegrationTestAPI } from '../../support/integration/http/http-integration.test-api.js';

const api = new HttpIntegrationTestAPI();
const changedAt = '2026-11-25T09:00:00.000Z';

function progress(gameId: string, snapshot: object) {
  return { gameId, ...snapshot, updatedAt: changedAt };
}

describe('UC-009 HTTP progress synchronization', () => {
  beforeAll(async () => api.whenServerStarts());
  beforeEach(async () => {
    await api.whenDatabaseIsCleaned();
    await api.whenLevelFixturesAreStored();
  });
  afterAll(async () => api.whenServerStops());

  it.each([
    ['hexa-lines', HttpIntegrationMother.scoreProgress(120)],
    ['hexa-merge', HttpIntegrationMother.scoreProgress(240)],
    ['hexa-relic', HttpIntegrationMother.scoreProgress(360)],
    ['hexa-fit', HttpIntegrationMother.levelProgress('fit-003')],
    ['hexa-sort', HttpIntegrationMother.levelProgress('sort-001', 0, 70)],
  ])(
    'should_save_and_retrieve_%s_progress_through_the_configured_http_api',
    async (gameId, snapshot) => {
      // Arrange
      const player = await api.whenPlayerIsRegistered();

      // Act
      const saved = await api.whenProgressIsSaved(
        gameId,
        snapshot,
        player.token,
      );
      const retrieved = await api.whenProgressIsRead(gameId, player.token);
      const listed = await api.whenPlayerProgressIsListed(player.token);

      // Assert
      expect(saved.status).toBe(200);
      expect(saved.body).toEqual(progress(gameId, snapshot));
      expect(retrieved.status).toBe(200);
      expect(retrieved.body).toEqual(saved.body);
      expect(listed.status).toBe(200);
      expect(listed.body.items).toContainEqual(saved.body);
      expect(await api.whenProgressRecordsAreCounted()).toBe(1);
    },
  );

  it('should_keep_progress_isolated_by_player_and_game', async () => {
    // Arrange
    const first = await api.whenPlayerIsRegistered(
      HttpIntegrationMother.playerName('first'),
    );
    const second = await api.whenPlayerIsRegistered(
      HttpIntegrationMother.playerName('second'),
    );
    const lines = HttpIntegrationMother.scoreProgress(120);
    const merge = HttpIntegrationMother.scoreProgress(240);

    // Act
    const firstLines = await api.whenProgressIsSaved(
      'hexa-lines',
      lines,
      first.token,
    );
    const firstMerge = await api.whenProgressIsSaved(
      'hexa-merge',
      merge,
      first.token,
    );
    const secondLines = await api.whenProgressIsSaved(
      'hexa-lines',
      HttpIntegrationMother.scoreProgress(50),
      second.token,
    );
    const firstOtherGame = await api.whenProgressIsRead(
      'hexa-fit',
      first.token,
    );
    const firstList = await api.whenPlayerProgressIsListed(first.token);
    const secondList = await api.whenPlayerProgressIsListed(second.token);

    // Assert
    expect([firstLines.status, firstMerge.status, secondLines.status]).toEqual([
      200, 200, 200,
    ]);
    expect(firstOtherGame.status).toBe(200);
    expect(firstOtherGame.body).toEqual({
      gameId: 'hexa-fit',
      bestScore: null,
      levels: {},
      updatedAt: null,
    });
    expect(firstList.body.items).toEqual(
      expect.arrayContaining([firstLines.body, firstMerge.body]),
    );
    expect(firstList.body.items).toHaveLength(2);
    expect(secondList.body.items).toEqual([secondLines.body]);
    expect(await api.whenProgressRecordsAreCounted()).toBe(3);
  });

  it('should_reject_unauthenticated_progress_writes_without_persisting_data', async () => {
    // Arrange
    const snapshot = HttpIntegrationMother.scoreProgress(120);

    // Act
    const reply = await api.whenUnauthenticatedProgressIsSaved(
      'hexa-lines',
      snapshot,
    );

    // Assert
    expect(reply.status).toBe(401);
    expect(reply.body).toMatchObject({
      statusCode: 401,
      message: 'Authentication required',
    });
    expect(await api.whenProgressRecordsAreCounted()).toBe(0);
  });

  it('should_reject_malformed_json_without_persisting_progress', async () => {
    // Arrange
    const player = await api.whenPlayerIsRegistered();

    // Act
    const reply = await api.whenMalformedProgressIsSaved(
      'hexa-lines',
      '{"bestScore":',
      player.token,
    );

    // Assert
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({
      statusCode: 400,
      message: 'Invalid request',
    });
    expect(await api.whenProgressRecordsAreCounted()).toBe(0);
  });

  it('should_reject_wrong_game_level_progress_without_persisting_data', async () => {
    // Arrange
    const player = await api.whenPlayerIsRegistered();
    const snapshot = HttpIntegrationMother.levelProgress('sort-001');

    // Act
    const reply = await api.whenProgressIsSaved(
      'hexa-fit',
      snapshot,
      player.token,
    );

    // Assert
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({
      statusCode: 400,
      message: 'Invalid request',
    });
    expect(reply.body.details).not.toHaveLength(0);
    expect(await api.whenProgressRecordsAreCounted()).toBe(0);
  });
});
