import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection, Model } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../../src/infrastructure/app.module.js';
import { configureApp } from '../../../../src/infrastructure/http/configure-app.js';
import { CLOCK } from '../../../../src/infrastructure/tokens.js';
import {
  PROGRESS_MODEL,
  type ProgressDocument,
} from '../../../../src/adapters/persistence/mongo/progress.schema.js';
import type { LevelDocument } from '../../../../src/adapters/persistence/mongo/level.schema.js';
import {
  PERSONAL_BEST_MODEL,
  type PersonalBestDocument,
} from '../../../../src/adapters/persistence/mongo/personal-best.schema.js';
import { getModelToken } from '@nestjs/mongoose';
import { HttpIntegrationMother } from './http-integration.mother.js';

export type HttpReply = { status: number; body: Record<string, unknown> };
type RegistrationResponse = {
  user: { id: string };
  accessToken: string;
};
export type RegisteredPlayer = { id: string; token: string; username: string };

export class HttpIntegrationTestAPI {
  private app!: INestApplication<App>;
  private connection!: Connection;
  private currentTime = new Date('2026-11-25T09:00:00.000Z');
  private started = false;

  async whenServerStarts(): Promise<void> {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CLOCK)
      .useValue({ now: () => new Date(this.currentTime) })
      .compile();
    this.app = module.createNestApplication();
    configureApp(this.app);
    try {
      await this.app.init();
      this.connection = this.app.get<Connection>(getConnectionToken());
      const progress = this.app.get<Model<ProgressDocument>>(
        getModelToken(PROGRESS_MODEL),
      );
      await progress.createCollection();
      await progress.createIndexes();
      const personalBest = this.app.get<Model<PersonalBestDocument>>(
        getModelToken(PERSONAL_BEST_MODEL),
      );
      await personalBest.createCollection();
      await personalBest.createIndexes();
      this.started = true;
      await this.whenDatabaseIsCleaned();
      await this.whenLevelFixturesAreStored();
    } catch (error) {
      await this.app.close();
      throw error;
    }
  }

  async whenServerStops(): Promise<void> {
    if (this.started) await this.app.close();
    this.started = false;
  }

  whenTimeChangesTo(value: string): void {
    this.currentTime = new Date(value);
  }

  async whenDatabaseIsCleaned(): Promise<void> {
    const existing = new Set(
      (
        await this.connection
          .db!.listCollections({}, { nameOnly: true })
          .toArray()
      ).map(({ name }) => name),
    );
    await Promise.all(
      ['users', 'progress', 'levels', 'scores', 'personal_bests']
        .filter((name) => existing.has(name))
        .map((name) => this.connection.collection(name).deleteMany({})),
    );
  }

  async whenLevelFixturesAreStored(): Promise<void> {
    await this.connection
      .collection<LevelDocument>('levels')
      .insertMany(HttpIntegrationMother.levelDocuments());
  }

  async whenPlayerIsRegistered(
    username = HttpIntegrationMother.playerName(),
  ): Promise<RegisteredPlayer> {
    const response = await request(this.app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ username, password: 'correct-horse' });
    const body = response.body as RegistrationResponse;
    return { id: body.user.id, token: body.accessToken, username };
  }

  async whenProgressIsSaved(
    gameId: string,
    body: object,
    token: string,
  ): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer())
      .put(`/api/v1/progress/${gameId}`)
      .auth(token, { type: 'bearer' })
      .send(body);
    return { status: response.status, body: response.body };
  }

  async whenProgressIsRead(gameId: string, token: string): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer())
      .get(`/api/v1/progress/${gameId}`)
      .auth(token, { type: 'bearer' });
    return { status: response.status, body: response.body };
  }

  async whenPlayerProgressIsListed(token: string): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer())
      .get('/api/v1/progress')
      .auth(token, { type: 'bearer' });
    return { status: response.status, body: response.body };
  }

  async whenMalformedProgressIsSaved(
    gameId: string,
    body: string,
    token: string,
  ): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer())
      .put(`/api/v1/progress/${gameId}`)
      .auth(token, { type: 'bearer' })
      .set('Content-Type', 'application/json')
      .send(body);
    return { status: response.status, body: response.body };
  }

  async whenUnauthenticatedProgressIsSaved(
    gameId: string,
    body: object,
  ): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer())
      .put(`/api/v1/progress/${gameId}`)
      .send(body);
    return { status: response.status, body: response.body };
  }

  async whenScoreIsSubmitted(body: object, token: string): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer())
      .post('/api/v1/scores')
      .auth(token, { type: 'bearer' })
      .send(body);
    return { status: response.status, body: response.body };
  }

  async whenLeaderboardIsRead(
    gameId: string,
    token: string,
  ): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer())
      .get(`/api/v1/leaderboard/${gameId}`)
      .auth(token, { type: 'bearer' });
    return { status: response.status, body: response.body };
  }

  async whenStoredPersonalBestIsRead(
    gameId: string,
    userId: string,
  ): Promise<unknown> {
    return this.connection.collection('personal_bests').findOne({
      gameId,
      levelId: null,
      userId,
    });
  }

  async whenPublicLevelIsRead(levelId: string): Promise<HttpReply> {
    const response = await request(this.app.getHttpServer()).get(
      `/api/v1/levels/${levelId}`,
    );
    return { status: response.status, body: response.body };
  }

  async whenLevelIsWritten(body: object, token?: string): Promise<HttpReply> {
    const call = request(this.app.getHttpServer())
      .post('/api/v1/levels')
      .send(body);
    const response = token
      ? await call.auth(token, { type: 'bearer' })
      : await call;
    return { status: response.status, body: response.body };
  }

  async whenLevelDocumentsAreCounted(): Promise<number> {
    return this.connection.collection('levels').countDocuments();
  }

  async whenProgressRecordsAreCounted(): Promise<number> {
    return this.connection.collection('progress').countDocuments();
  }
}
