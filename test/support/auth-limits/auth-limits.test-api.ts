import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/infrastructure/app.module.js';
import { configureApp } from '../../../src/infrastructure/http/configure-app.js';
import { CLOCK, PASSWORD_HASHER } from '../../../src/infrastructure/tokens.js';
import { FakePasswordHasher } from '../fakes.js';
import type { Password } from '../../../src/domain/user/password.js';
import type { PasswordHash } from '../../../src/domain/user/password-hash.js';

class ControlledPasswordHasher extends FakePasswordHasher {
  private held = false;
  private failures = 0;
  private pending: Array<() => void> = [];
  private waiting?: { count: number; resolve: () => void };

  hold(): void {
    this.held = true;
  }
  failNext(): void {
    this.failures += 1;
  }
  release(): void {
    this.held = false;
    for (const resolve of this.pending.splice(0)) resolve();
  }

  whenPending(count: number): Promise<void> {
    if (this.pending.length >= count) return Promise.resolve();
    return new Promise((resolve) => {
      this.waiting = { count, resolve };
    });
  }

  override async hash(password: Password): Promise<PasswordHash> {
    if (this.held && this.pending.length < 2) {
      await new Promise<void>((resolve) => {
        this.pending.push(resolve);
        if (this.waiting && this.pending.length >= this.waiting.count) {
          this.waiting.resolve();
          this.waiting = undefined;
        }
      });
    }
    if (this.failures > 0) {
      this.failures -= 1;
      throw new Error('Test-only hashing failure');
    }
    return super.hash(password);
  }
}

export class AuthLimitsTestAPI {
  private readonly hasher = new ControlledPasswordHasher();
  private app!: INestApplication<App>;
  private connection!: Connection;
  private instant = new Date('2026-11-25T09:00:00.000Z');

  async whenServerStarts(): Promise<void> {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PASSWORD_HASHER)
      .useValue(this.hasher)
      .overrideProvider(CLOCK)
      .useValue({ now: () => new Date(this.instant) })
      .compile();
    this.app = module.createNestApplication();
    configureApp(this.app);
    await this.app.init();
    this.connection = this.app.get<Connection>(getConnectionToken());
    await this.connection.collection('users').deleteMany({});
  }

  async whenServerStops(): Promise<void> {
    await this.app.close();
  }

  async whenAuthenticationIsRequested(
    route: 'login' | 'register',
    body: object,
  ) {
    const response = await request(this.app.getHttpServer())
      .post(`/api/v1/auth/${route}`)
      .send(body);
    return {
      status: response.status,
      body: response.body as Record<string, unknown>,
      retryAfter: response.headers['retry-after'] as string | undefined,
      exposedHeaders: response.headers['access-control-expose-headers'] as
        string | undefined,
    };
  }

  givenHashingIsPending(): void {
    this.hasher.hold();
  }
  givenNextHashFails(): void {
    this.hasher.failNext();
  }
  whenHashesComplete(): void {
    this.hasher.release();
  }
  whenTwoHashesArePending(): Promise<void> {
    return this.hasher.whenPending(2);
  }

  async whenPlayerIsRegistered() {
    const response = await this.whenAuthenticationIsRequested('register', {
      username: 'quota_owner',
      password: 'correct-horse',
    });
    if (response.status !== 201) throw new Error('Test registration failed');
    return { token: response.body.accessToken as string };
  }

  async whenUserRecordsAreCounted(): Promise<number> {
    return this.connection.collection('users').countDocuments();
  }

  async whenPublicHealthIsRead() {
    return (await request(this.app.getHttpServer()).get('/health')).status;
  }

  async whenAuthPreflightIsRequested() {
    return (
      await request(this.app.getHttpServer())
        .options('/api/v1/auth/login')
        .set('Origin', 'https://example.test')
        .set('Access-Control-Request-Method', 'POST')
    ).status;
  }

  async whenCurrentUserIsRead(token: string) {
    return (
      await request(this.app.getHttpServer())
        .get('/api/v1/auth/me')
        .auth(token, { type: 'bearer' })
    ).status;
  }

  async whenProgressIsRead(gameId: string, token: string) {
    const response = await request(this.app.getHttpServer())
      .get(`/api/v1/progress/${gameId}`)
      .auth(token, { type: 'bearer' });
    return { status: response.status };
  }

  whenSecondsElapse(seconds: number): void {
    this.instant = new Date(
      Date.parse('2026-11-25T09:00:00.000Z') + seconds * 1000,
    );
  }
}
