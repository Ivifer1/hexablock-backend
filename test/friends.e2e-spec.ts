import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/infrastructure/app.module.js';
import { configureApp } from '../src/infrastructure/http/configure-app.js';

describe('UC-012 & UC-013 friends and friends leaderboard (e2e)', () => {
  let app: INestApplication<App>;
  let db: Connection;

  const http = () => request(app.getHttpServer());

  async function register(username: string): Promise<string> {
    const response = await http()
      .post('/api/v1/auth/register')
      .send({ username, password: 'correct-horse-battery' })
      .expect(201);
    return (response.body as { accessToken: string }).accessToken;
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get<Connection>(getConnectionToken());
    await db.syncIndexes();
  });

  afterEach(async () => {
    await db.collection('friendships').deleteMany({});
    await db.collection('personal_bests').deleteMany({});
    await db.collection('users').deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  it('should_invite_accept_and_filter_leaderboard_by_friends_when_authenticated', async () => {
    // Arrange
    const sebasToken = await register('sebas_e2e');
    const iviferToken = await register('ivifer_e2e');
    const strangerToken = await register('stranger_e2e');

    await http()
      .post('/api/v1/scores')
      .auth(sebasToken, { type: 'bearer' })
      .send({ gameId: 'hexa-lines', score: 1200 })
      .expect(201);
    await http()
      .post('/api/v1/scores')
      .auth(iviferToken, { type: 'bearer' })
      .send({ gameId: 'hexa-lines', score: 3400 })
      .expect(201);
    await http()
      .post('/api/v1/scores')
      .auth(strangerToken, { type: 'bearer' })
      .send({ gameId: 'hexa-lines', score: 99999 })
      .expect(201);

    // Act — invite & accept
    const inviteRes = await http()
      .post('/api/v1/friends/invitations')
      .auth(sebasToken, { type: 'bearer' })
      .send({ username: 'ivifer_e2e' })
      .expect(201);
    const friendshipId = (inviteRes.body as { friendshipId: string })
      .friendshipId;

    await http()
      .post(`/api/v1/friends/invitations/${friendshipId}/accept`)
      .auth(iviferToken, { type: 'bearer' })
      .expect(200);

    const friendsBoard = await http()
      .get('/api/v1/leaderboard/hexa-lines?audience=friends')
      .auth(sebasToken, { type: 'bearer' })
      .expect(200);

    const globalBoard = await http()
      .get('/api/v1/leaderboard/hexa-lines?audience=global')
      .auth(sebasToken, { type: 'bearer' })
      .expect(200);

    // Assert
    const friendsEntries = (
      friendsBoard.body as { entries: { username: string; rank: number }[] }
    ).entries;
    const globalEntries = (
      globalBoard.body as { entries: { username: string; rank: number }[] }
    ).entries;

    expect(friendsEntries.map((e) => e.username)).toEqual([
      'ivifer_e2e',
      'sebas_e2e',
    ]);
    expect(globalEntries.map((e) => e.username)).toEqual([
      'stranger_e2e',
      'ivifer_e2e',
      'sebas_e2e',
    ]);
  });

  it('should_reject_unauthenticated_friends_requests_with_401', async () => {
    // Act & Assert
    await http().get('/api/v1/friends').expect(401);
  });
});
