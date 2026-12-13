import { Module } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthController } from '../../adapters/http/auth/auth.controller.js';
import { AuthAttemptLimiter } from '../../adapters/http/auth/auth-attempt-limiter.js';
import {
  GET_CURRENT_USER_USE_CASE,
  LOGIN_USE_CASE,
  REGISTER_USE_CASE,
  TOKEN_VERIFIER,
} from '../../adapters/http/auth/auth.tokens.js';
import { JwtAuthGuard } from '../../adapters/http/auth/jwt-auth.guard.js';
import { MongoUserRepository } from '../../adapters/persistence/mongo/mongo-user.repository.js';
import {
  USER_MODEL,
  UserDocument,
  UserSchema,
} from '../../adapters/persistence/mongo/user.schema.js';
import { JwtTokenIssuer } from '../../adapters/security/jwt-token-issuer.js';
import { ScryptPasswordHasher } from '../../adapters/security/scrypt-password-hasher.js';
import { StructuredUseCaseLogger } from '../../adapters/system/structured-use-case-logger.js';
import { SystemClock } from '../../adapters/system/system-clock.js';
import { LoggingTimingUseCaseDecorator } from '../../application/decorators/logging-timing-use-case.decorator.js';
import { IClock } from '../../application/ports/clock.js';
import type { IUseCaseLogger } from '../../application/ports/logger.js';
import { IPasswordHasher } from '../../application/ports/password-hasher.js';
import { ITokenIssuer } from '../../application/ports/token-issuer.js';
import { IUserRepository } from '../../application/ports/user-repository.js';
import { GetCurrentUserUseCase } from '../../application/use-cases/get-current-user.use-case.js';
import { LoginUseCase } from '../../application/use-cases/login.use-case.js';
import { RegisterUseCase } from '../../application/use-cases/register.use-case.js';
import { readAuthConfig } from '../config/auth.config.js';
import {
  CLOCK,
  PASSWORD_HASHER,
  TOKEN_ISSUER,
  USE_CASE_LOGGER,
  USER_REPOSITORY,
} from '../tokens.js';

// Composition root of authentication: the only place that knows which adapter
// stands behind each port. Use cases are plain classes built by factories.
@Module({
  imports: [
    MongooseModule.forFeature([{ name: USER_MODEL, schema: UserSchema }]),
    JwtModule.registerAsync({
      useFactory: () => ({ secret: readAuthConfig(process.env).jwtSecret }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: CLOCK, useFactory: () => new SystemClock() },
    { provide: USE_CASE_LOGGER, useFactory: () => new StructuredUseCaseLogger() },
    {
      provide: AuthAttemptLimiter,
      useFactory: (clock: IClock) => new AuthAttemptLimiter(clock),
      inject: [CLOCK],
    },
    { provide: PASSWORD_HASHER, useFactory: () => new ScryptPasswordHasher() },
    {
      provide: USER_REPOSITORY,
      useFactory: (model: Model<UserDocument>) =>
        new MongoUserRepository(model),
      inject: [getModelToken(USER_MODEL)],
    },
    // One JwtTokenIssuer: use cases see it as the ITokenIssuer port, the
    // guard uses it to verify tokens.
    {
      provide: JwtTokenIssuer,
      useFactory: (jwt: JwtService) =>
        new JwtTokenIssuer(
          jwt,
          readAuthConfig(process.env).jwtExpiresInSeconds,
        ),
      inject: [JwtService],
    },
    { provide: TOKEN_ISSUER, useExisting: JwtTokenIssuer },
    { provide: TOKEN_VERIFIER, useExisting: JwtTokenIssuer },
    JwtAuthGuard,
    {
      provide: REGISTER_USE_CASE,
      useFactory: (
        users: IUserRepository,
        hasher: IPasswordHasher,
        clock: IClock,
        tokens: ITokenIssuer,
        logger: IUseCaseLogger,
      ) =>
        new LoggingTimingUseCaseDecorator(
          new RegisterUseCase(users, hasher, clock, tokens),
          'auth.register',
          clock,
          logger,
        ),
      inject: [
        USER_REPOSITORY,
        PASSWORD_HASHER,
        CLOCK,
        TOKEN_ISSUER,
        USE_CASE_LOGGER,
      ],
    },
    {
      provide: LOGIN_USE_CASE,
      useFactory: (
        users: IUserRepository,
        hasher: IPasswordHasher,
        tokens: ITokenIssuer,
        clock: IClock,
        logger: IUseCaseLogger,
      ) =>
        new LoggingTimingUseCaseDecorator(
          new LoginUseCase(users, hasher, tokens),
          'auth.login',
          clock,
          logger,
        ),
      inject: [
        USER_REPOSITORY,
        PASSWORD_HASHER,
        TOKEN_ISSUER,
        CLOCK,
        USE_CASE_LOGGER,
      ],
    },
    {
      provide: GET_CURRENT_USER_USE_CASE,
      useFactory: (
        users: IUserRepository,
        clock: IClock,
        logger: IUseCaseLogger,
      ) =>
        new LoggingTimingUseCaseDecorator(
          new GetCurrentUserUseCase(users),
          'auth.get_current_user',
          clock,
          logger,
        ),
      inject: [USER_REPOSITORY, CLOCK, USE_CASE_LOGGER],
    },
  ],
  // Other modules protect their 🔒 routes with the same guard.
  exports: [
    JwtAuthGuard,
    JwtTokenIssuer,
    TOKEN_VERIFIER,
    GET_CURRENT_USER_USE_CASE,
    CLOCK,
    USE_CASE_LOGGER,
    USER_REPOSITORY,
  ],
})
export class AuthModule {}
