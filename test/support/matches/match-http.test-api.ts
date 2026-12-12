import type { INestApplication } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection, Model } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { expect } from 'vitest';
import { PROGRESS_MODEL } from '../../../src/adapters/persistence/mongo/progress.schema.js';
import { PERSONAL_BEST_MODEL } from '../../../src/adapters/persistence/mongo/personal-best.schema.js';
import type { LevelDocument } from '../../../src/adapters/persistence/mongo/level.schema.js';
import { configureOpenApi } from '../../../src/infrastructure/http/configure-openapi.js';
import { AppModule } from '../../../src/infrastructure/app.module.js';
import { configureApp } from '../../../src/infrastructure/http/configure-app.js';
import { CLOCK } from '../../../src/infrastructure/tokens.js';
import { HttpIntegrationMother } from '../integration/http/http-integration.mother.js';
import { LevelMother } from '../levels/level.mother.js';

type Player = 'ana' | 'luis' | 'eva';
interface Account {
  user: { id: string };
  accessToken: string;
}
const base = '/api/v1/matches';
const origin = '2026-12-11T12:00:00.000Z';
const start = '2026-12-11T12:00:03.000Z';
const end = '2026-12-11T12:03:03.000Z';

export class MatchHttpTestAPI {
  private app!: INestApplication<App>;
  private db!: Connection;
  private players = {} as Record<Player, Account>;
  private friendshipId!: string;
  private now = origin;
  private id = '';
  private terminalResponse!: unknown;
  private terminalRace!: [request.Response, request.Response];
  private get route() {
    return base + '/' + this.id;
  }

  private get server() {
    return request(this.app.getHttpServer());
  }

  private token(actor: Player) {
    return this.players[actor].accessToken;
  }

  private get creation() {
    return {
      matchId: this.id,
      friendshipId: this.friendshipId,
      levelId: 'sort-001',
    };
  }

  async start() {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CLOCK)
      .useValue({ now: () => new Date(this.now) })
      .compile();
    this.app = module.createNestApplication();
    configureApp(this.app);
    configureOpenApi(this.app);
    await this.app.init();
    this.db = this.app.get<Connection>(getConnectionToken());
    for (const modelName of [PROGRESS_MODEL, PERSONAL_BEST_MODEL]) {
      const model = this.app.get<Model<unknown>>(getModelToken(modelName));
      await model.createCollection();
      await model.createIndexes();
    }
    await this.db
      .collection<LevelDocument>('levels')
      .insertMany(HttpIntegrationMother.levelDocuments());
    for (const actor of ['ana', 'luis', 'eva'] as const) {
      const response = await this.server
        .post('/api/v1/auth/register')
        .send({ username: 'player_' + actor, password: 'correct-horse' })
        .expect(201);
      this.players[actor] = response.body as Account;
    }
    await this.befriendLuis();
  }

  private async befriendLuis() {
    const invitation = await this.server
      .post('/api/v1/friends/invitations')
      .auth(this.token('ana'), { type: 'bearer' })
      .send({ username: 'player_luis' })
      .expect(201);
    this.friendshipId = (
      invitation.body as { friendshipId: string }
    ).friendshipId;
    await this.server
      .post('/api/v1/friends/invitations/' + this.friendshipId + '/accept')
      .auth(this.token('luis'), { type: 'bearer' })
      .expect(200);
  }

  async resetRound() {
    this.now = origin;
    for (const collection of ['matches', 'progress', 'personal_bests']) {
      await this.db.collection(collection).deleteMany({});
    }
  }

  async stop() {
    await this.app?.close();
  }

  givenNewChallenge() {
    this.now = origin;
    this.id = crypto.randomUUID();
    return this;
  }

  private create() {
    return this.server
      .post(base)
      .auth(this.token('ana'), { type: 'bearer' })
      .send(this.creation);
  }

  private read(actor: Player = 'ana') {
    return this.server
      .get(this.route)
      .auth(this.token(actor), { type: 'bearer' });
  }

  private put(actor: Player, action: string, body: object | string = {}) {
    return this.server
      .put(this.route + '/' + action)
      .auth(this.token(actor), { type: 'bearer' })
      .set('Content-Type', 'application/json')
      .send(body);
  }

  async givenWaiting() {
    this.givenNewChallenge();
    await this.create().expect(201);
    return this;
  }

  async givenPlaying() {
    await this.givenWaiting();
    await this.put('ana', 'ready').expect(200);
    await this.put('luis', 'ready').expect(200);
    this.now = start;
    return this;
  }

  async whenSpecificationIsRead() {
    const response = await this.server.get('/docs-json').expect(200);
    const { paths } = response.body as {
      paths: Record<string, Record<string, { security: object[] }>>;
    };
    for (const [path, method] of [
      [base, 'get'],
      [base, 'post'],
      [base + '/{id}', 'get'],
      [base + '/{id}/score', 'put'],
      [base + '/{id}/ready', 'put'],
      [base + '/{id}/abandon', 'put'],
    ]) {
      expect(paths[path][method].security).toContainEqual({ bearer: [] });
    }
  }

  async whenOldScoreFieldsRound() {
    const auth = this.token('ana');
    await this.server
      .put('/api/v1/progress/hexa-lines')
      .auth(auth, { type: 'bearer' })
      .set('Content-Type', 'application/json')
      .send('{"bestScore":2.0000000000000001,"levels":{}}')
      .expect(400);
    await this.server
      .put('/api/v1/progress/hexa-fit')
      .auth(auth, { type: 'bearer' })
      .set('Content-Type', 'application/json')
      .send(
        '{"bestScore":null,"levels":{"fit-003":{"completed":true,"stars":2.0000000000000001,"bestScore":1}}}',
      )
      .expect(400);
    await this.server
      .post('/api/v1/scores')
      .auth(auth, { type: 'bearer' })
      .set('Content-Type', 'application/json')
      .send('{"gameId":"hexa-lines","score":2.0000000000000001}')
      .expect(400);
  }

  async whenRemovedFriendReadies() {
    await this.put('ana', 'ready').expect(200);
    await this.server
      .delete('/api/v1/friends/' + this.friendshipId)
      .auth(this.token('ana'), { type: 'bearer' })
      .expect(204);
    try {
      await this.put('luis', 'ready').expect(403);
      const reply = await this.read().expect(200);
      expect(reply.body).toMatchObject({
        status: 'waiting',
        startsAt: null,
        revision: 1,
      });
    } finally {
      await this.befriendLuis();
    }
  }

  async whenGuestReads() {
    this.givenNewChallenge();
    await this.server.post(base).send(this.creation).expect(401);
    await this.server.get(this.route).expect(401);
    for (const action of ['ready', 'score', 'abandon'])
      await this.server.put(this.route + '/' + action).expect(401);
    await this.server.get(base).expect(401);
  }

  async whenOutsiderTriesToParticipate() {
    await this.read('eva').expect(404);
    for (const action of ['ready', 'abandon', 'score']) {
      await this.put(
        'eva',
        action,
        action === 'score' ? { sequence: 1, score: 91, finished: true } : {},
      ).expect(404);
    }
    await this.server
      .get(base)
      .auth(this.token('eva'), { type: 'bearer' })
      .expect(200, { matches: [] });
    const reply = await this.read().expect(200);
    expect(reply.body).toMatchObject({ revision: 0, status: 'waiting' });
  }

  async whenInvitationsAreRead() {
    const reply = await this.server
      .get(base)
      .auth(this.token('luis'), { type: 'bearer' })
      .expect(200);
    expect(reply.body).toMatchObject({
      matches: expect.arrayContaining([
        expect.objectContaining({ id: this.id, status: 'waiting' }),
      ]),
    });
  }

  async whenCreationIsRetried() {
    const [first, second] = await Promise.all([
      this.create().expect(201),
      this.create().expect(201),
    ]);
    expect(first.body).toEqual(second.body);
    expect(first.body).toMatchObject({
      id: this.id,
      revision: 0,
      startsAt: null,
      deadlineAt: null,
      serverNow: origin,
      status: 'waiting',
      winnerId: null,
      level: LevelMother.documentedSort(),
      seed: expect.any(Number),
      players: [
        {
          userId: this.players.ana.user.id,
          score: 0,
          sequence: 0,
          finished: false,
          abandoned: false,
          ready: false,
        },
        {
          userId: this.players.luis.user.id,
          score: 0,
          sequence: 0,
          finished: false,
          abandoned: false,
          ready: false,
        },
      ],
    });
    await this.server
      .post(base)
      .auth(this.token('luis'), { type: 'bearer' })
      .send(this.creation)
      .expect(409);
  }

  async whenBothReady() {
    await Promise.all([
      this.put('ana', 'ready').expect(200),
      this.put('luis', 'ready').expect(200),
    ]);
    const first = await this.read().expect(200);
    expect(first.body).toMatchObject({
      status: 'countdown',
      revision: 2,
      startsAt: start,
      deadlineAt: end,
    });
    this.now = '2026-12-11T12:01:00.000Z';
    const replay = await this.put('ana', 'ready').expect(200);
    const rejoined = await this.read('luis').expect(200);
    expect(rejoined.body).toEqual(replay.body);
    expect(rejoined.body).toMatchObject({
      status: 'playing',
      revision: 2,
      startsAt: start,
      deadlineAt: end,
      serverNow: this.now,
    });
  }

  async givenBothPlayersScoreConcurrently() {
    const ana = { sequence: 1, score: 80, finished: false };
    await Promise.all([
      this.put('ana', 'score', ana).expect(200),
      this.put('luis', 'score', { ...ana, score: 85 }).expect(200),
    ]);
    const current = await this.read().expect(200);
    expect(current.body).toMatchObject({
      revision: 4,
      status: 'playing',
      players: [{ score: 80 }, { score: 85 }],
    });
  }

  async whenAnaRunsOutOfMoves() {
    const result = await this.put('ana', 'score', {
      sequence: 2,
      score: 90,
      finished: true,
    }).expect(200);
    this.terminalResponse = result.body;
  }

  async thenLuisWinsAndTheResultCannotChange() {
    expect(this.terminalResponse).toMatchObject({
      revision: 5,
      status: 'finished',
      winnerId: this.players.luis.user.id,
      players: [
        { sequence: 2, score: 90, finished: true, abandoned: false },
        { sequence: 1, score: 85, finished: false, abandoned: false },
      ],
    });
    const ana = { sequence: 2, score: 90, finished: true };
    const replay = await this.put('ana', 'score', ana).expect(200);
    expect(replay.body).toEqual(this.terminalResponse);
    await this.put('ana', 'score', { ...ana, score: 91 }).expect(409);
    await this.put('luis', 'score', { ...ana, finished: false }).expect(409);
    await this.put('luis', 'abandon').expect(409);
    const final = await this.read('luis').expect(200);
    expect(final.body).toEqual(this.terminalResponse);
    expect(await this.db.collection('progress').countDocuments()).toBe(0);
    expect(await this.db.collection('personal_bests').countDocuments()).toBe(0);
  }

  async whenBothReportNoMoves() {
    const ana = { sequence: 1, score: 90, finished: true };
    this.terminalRace = await Promise.all([
      this.put('ana', 'score', ana),
      this.put('luis', 'score', { ...ana, score: 85 }),
    ]);
  }

  async thenOnlyTheFirstLossCounts() {
    const [ana, luis] = this.terminalRace;
    expect([ana.status, luis.status].sort((a, b) => a - b)).toEqual([200, 409]);
    const final = await this.read().expect(200);
    expect(final.body).toEqual(ana.status === 200 ? ana.body : luis.body);
    expect(final.body).toMatchObject({
      revision: 3,
      status: 'finished',
      ...(ana.status === 200
        ? {
            winnerId: this.players.luis.user.id,
            players: [
              { score: 90, finished: true },
              { score: 0, finished: false },
            ],
          }
        : {
            winnerId: this.players.ana.user.id,
            players: [
              { score: 0, finished: false },
              { score: 85, finished: true },
            ],
          }),
    });
  }

  async whenTimeRunsOut() {
    await this.put('ana', 'score', {
      sequence: 1,
      score: 50,
      finished: false,
    }).expect(200);
    this.now = end;
    await this.put('luis', 'score', {
      sequence: 1,
      score: 99,
      finished: false,
    }).expect(409);
    const final = await this.read().expect(200);
    expect(final.body).toMatchObject({
      status: 'finished',
      winnerId: this.players.ana.user.id,
      players: [{ score: 50 }, { score: 0 }],
    });
    const list = await this.server
      .get(base)
      .auth(this.token('ana'), { type: 'bearer' })
      .expect(200);
    expect((list.body as { matches: object[] }).matches).not.toContainEqual(
      expect.objectContaining({ id: this.id }),
    );
  }

  async whenLeaderAbandons() {
    await this.put('ana', 'score', {
      sequence: 1,
      score: 50,
      finished: false,
    }).expect(200);
    await this.put('luis', 'score', {
      sequence: 1,
      score: 10,
      finished: false,
    }).expect(200);
    const reply = await this.put('ana', 'abandon').expect(200);
    const retry = await this.put('ana', 'abandon').expect(200);
    expect(retry.body).toEqual(reply.body);
    expect(reply.body).toMatchObject({
      status: 'finished',
      winnerId: this.players.luis.user.id,
      players: [
        { score: 50, abandoned: true },
        { score: 10, finished: false, abandoned: false },
      ],
    });
  }

  async whenInvalidReportsArrive() {
    for (const payload of [
      '{"sequence":1.0000000000000001,"score":1,"finished":false}',
      '{"sequence":1,"score":2.0000000000000001,"finished":false}',
      { sequence: 0, score: 1, finished: false },
      { sequence: 1, score: 3, finished: 'false' },
      {
        sequence: 1,
        score: 3,
        finished: false,
        userId: this.players.luis.user.id,
      },
    ]) {
      await this.put('ana', 'score', payload).expect(400);
    }
    const after = await this.read().expect(200);
    expect(after.body).toMatchObject({
      revision: 2,
      players: [
        { score: 0, sequence: 0 },
        { score: 0, sequence: 0 },
      ],
    });
  }

  async whenLevelChanges() {
    const before = await this.read().expect(200);
    const levels = this.db.collection<LevelDocument>('levels');
    await levels.updateOne(
      { gameId: 'hexa-sort' },
      { $set: { 'name.en': 'Replacement' } },
    );
    try {
      const after = await this.read('luis').expect(200);
      expect(after.body).toEqual(before.body);
    } finally {
      await levels.updateOne(
        { gameId: 'hexa-sort' },
        { $set: { 'name.en': 'First colours' } },
      );
    }
  }
}
