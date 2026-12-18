import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { ConfigService } from '@nestjs/config';

import { AuthModule } from './auth.module';
import { AuthController } from './auth.controller';
import { GoogleAuthController } from './google-auth.controller';
import { OtpController } from './otp.controller';
import { SessionsController } from './sessions.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { GoogleAuthService } from './google-auth.service';
import { GoogleStrategy } from './strategies/google.strategy';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { OtpService } from './otp.service';
import { SessionsService } from './sessions.service';
import { ReferralsModule } from '../referrals/referrals.module';
import { PrismaService } from '../../prisma/prisma.service';

describe('AuthModule', () => {
  describe('module metadata', () => {
    it('should register the expected controllers', () => {
      const controllers = Reflect.getMetadata('controllers', AuthModule) ?? [];

      expect(controllers).toEqual(
        expect.arrayContaining([
          AuthController,
          GoogleAuthController,
          OtpController,
          SessionsController,
        ]),
      );
    });

    it('should register the expected providers', () => {
      const providers = Reflect.getMetadata('providers', AuthModule) ?? [];

      expect(providers).toEqual(
        expect.arrayContaining([
          AuthService,
          CaptchaService,
          JwtStrategy,
          GoogleAuthService,
          GoogleStrategy,
          GoogleAuthGuard,
          OtpService,
          SessionsService,
        ]),
      );
    });

    it('should register the expected imports', () => {
      const imports = Reflect.getMetadata('imports', AuthModule) ?? [];

      expect(imports).toEqual(
        expect.arrayContaining([
          PassportModule,
          ThrottlerModule,
          JwtModule,
          ReferralsModule,
        ]),
      );
    });

    it('should export the expected providers', () => {
      const exports = Reflect.getMetadata('exports', AuthModule) ?? [];

      expect(exports).toEqual(
        expect.arrayContaining([AuthService, OtpService, SessionsService]),
      );
    });
  });

  describe('dependency resolution', () => {
    let moduleRef: TestingModule;

    const prismaMock = {
      user: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      session: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
      },
      otp: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const configServiceMock = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          JWT_SECRET: 'test-jwt-secret',
          JWT_EXPIRES_IN: '1h',
          JWT_REFRESH_SECRET: 'test-jwt-refresh-secret',
          JWT_REFRESH_EXPIRES_IN: '7d',
          GOOGLE_CLIENT_ID: 'test-google-client-id',
          GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
          GOOGLE_CALLBACK_URL: 'http://localhost:3000/auth/google/callback',
          CAPTCHA_SECRET: 'test-captcha-secret',
          OTP_TTL: '300',
        };
        return values[key];
      }),
    };

    beforeEach(async () => {
      process.env.JWT_SECRET = 'test-jwt-secret';
      process.env.JWT_EXPIRES_IN = '1h';
      process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret';
      process.env.JWT_REFRESH_EXPIRES_IN = '7d';
      process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
      process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';
      process.env.GOOGLE_CALLBACK_URL =
        'http://localhost:3000/auth/google/callback';

      moduleRef = await Test.createTestingModule({
        imports: [AuthModule],
      })
        .overrideProvider(PrismaService)
        .useValue(prismaMock)
        .overrideProvider(ConfigService)
        .useValue(configServiceMock)
        .overrideProvider(JwtService)
        .useValue({
          sign: jest.fn().mockReturnValue('signed-token'),
          verify: jest.fn().mockReturnValue({ sub: 'user-id' }),
          decode: jest.fn(),
        })
        .compile();
    });

    afterEach(async () => {
      if (moduleRef) {
        await moduleRef.close();
      }
      jest.clearAllMocks();
    });

    it('should compile the module successfully', () => {
      expect(moduleRef).toBeDefined();
    });

    it('should resolve all registered providers', () => {
      expect(moduleRef.get(AuthService)).toBeDefined();
      expect(moduleRef.get(CaptchaService)).toBeDefined();
      expect(moduleRef.get(JwtStrategy)).toBeDefined();
      expect(moduleRef.get(GoogleAuthService)).toBeDefined();
      expect(moduleRef.get(GoogleStrategy)).toBeDefined();
      expect(moduleRef.get(GoogleAuthGuard)).toBeDefined();
      expect(moduleRef.get(OtpService)).toBeDefined();
      expect(moduleRef.get(SessionsService)).toBeDefined();
    });

    it('should resolve all registered controllers', () => {
      expect(moduleRef.get(AuthController)).toBeDefined();
      expect(moduleRef.get(GoogleAuthController)).toBeDefined();
      expect(moduleRef.get(OtpController)).toBeDefined();
      expect(moduleRef.get(SessionsController)).toBeDefined();
    });

    it('should expose exported providers to consuming modules', () => {
      expect(moduleRef.get(AuthService, { strict: false })).toBeDefined();
      expect(moduleRef.get(OtpService, { strict: false })).toBeDefined();
      expect(moduleRef.get(SessionsService, { strict: false })).toBeDefined();
    });

    it('should provide a Reflector for metadata access', () => {
      const reflector = moduleRef.get(Reflector, { strict: false });
      expect(reflector).toBeDefined();
    });
  });
});