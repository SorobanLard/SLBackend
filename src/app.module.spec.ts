import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { TerminusModule } from '@nestjs/terminus';
import { CacheModule } from '@nestjs/cache-manager';
import { APP_GUARD } from '@nestjs/core';
import { MiddlewareConsumer } from '@nestjs/common';

import { AppModule } from './app.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';
import { StellarModule } from './stellar/stellar.module';
import { StellarService } from './stellar/stellar.service';
import { QueueModule } from './queue/queue.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CoursesModule } from './courses/courses.module';
import { RoleThrottlerGuard } from './common/guards/role-throttler.guard';
import { RateLimitMiddleware } from './common/middleware/rate-limit.middleware';
import { WebhookSignatureMiddleware } from './common/middleware/webhook-signature.middleware';

describe('AppModule', () => {
  describe('module metadata', () => {
    const imports: any[] = Reflect.getMetadata('imports', AppModule) ?? [];
    const providers: any[] = Reflect.getMetadata('providers', AppModule) ?? [];
    const controllers: any[] = Reflect.getMetadata('controllers', AppModule) ?? [];
    const exports: any[] = Reflect.getMetadata('exports', AppModule) ?? [];

    it('should be defined', () => {
      expect(AppModule).toBeDefined();
    });

    it('should import the expected infrastructure modules', () => {
      expect(imports).toContain(ConfigModule);
      expect(imports).toContain(ThrottlerModule);
      expect(imports).toContain(ScheduleModule);
      expect(imports).toContain(TerminusModule);
      expect(imports).toContain(PrismaModule);
      expect(imports).toContain(StellarModule);
      expect(imports).toContain(CacheModule);
      expect(imports).toContain(QueueModule);
    });

    it('should import the expected feature modules', () => {
      expect(imports).toContain(AuthModule);
      expect(imports).toContain(UsersModule);
      expect(imports).toContain(CoursesModule);
    });

    it('should register the APP_GUARD provider using RoleThrottlerGuard', () => {
      const appGuardProvider = providers.find(
        (provider) =>
          provider &&
          typeof provider === 'object' &&
          provider.provide === APP_GUARD,
      );

      expect(appGuardProvider).toBeDefined();
      expect(appGuardProvider.useClass).toBe(RoleThrottlerGuard);
    });

    it('should not declare any controllers', () => {
      expect(controllers).toEqual([]);
    });

    it('should not declare any exports', () => {
      expect(exports).toEqual([]);
    });
  });

  describe('dependency resolution', () => {
    let moduleRef: TestingModule;

    const originalEnv = process.env;

    beforeAll(async () => {
      process.env = {
        ...originalEnv,
        NODE_ENV: 'test',
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/test',
        REDIS_URL: 'redis://localhost:6379',
        STELLAR_NETWORK: 'testnet',
        STELLAR_HORIZON_URL: 'https://horizon-testnet.stellar.org',
        STELLAR_SOROBAN_RPC_URL: 'https://soroban-testnet.stellar.org',
        JWT_SECRET: 'test-jwt-secret',
        JWT_EXPIRES_IN: '1h',
        CACHE_TTL: '60',
      };

      const prismaMock = {
        $connect: jest.fn(),
        $disconnect: jest.fn(),
        $on: jest.fn(),
        $transaction: jest.fn(),
        onModuleInit: jest.fn(),
        onModuleDestroy: jest.fn(),
      };

      const stellarMock = {
        onModuleInit: jest.fn(),
        onModuleDestroy: jest.fn(),
        getAccount: jest.fn(),
        submitTransaction: jest.fn(),
      };

      const queueMock = {
        add: jest.fn(),
        process: jest.fn(),
        close: jest.fn(),
        onModuleInit: jest.fn(),
        onModuleDestroy: jest.fn(),
      };

      const cacheMock = {
        get: jest.fn(),
        set: jest.fn(),
        del: jest.fn(),
        reset: jest.fn(),
      };

      moduleRef = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PrismaService)
        .useValue(prismaMock)
        .overrideProvider(StellarService)
        .useValue(stellarMock)
        .overrideProvider('BullQueue_default')
        .useValue(queueMock)
        .overrideProvider('CACHE_MANAGER')
        .useValue(cacheMock)
        .compile();
    });

    afterAll(async () => {
      if (moduleRef) {
        await moduleRef.close();
      }
      process.env = originalEnv;
    });

    it('should compile the module without missing-dependency errors', () => {
      expect(moduleRef).toBeDefined();
    });

    it('should resolve the Reflector provider', () => {
      expect(moduleRef.get(Reflector)).toBeDefined();
    });

    it('should resolve the APP_GUARD provider', () => {
      const guard = moduleRef.get(APP_GUARD, { strict: false });
      expect(guard).toBeDefined();
    });
  });

  describe('configure', () => {
    it('should apply RateLimitMiddleware to all routes and WebhookSignatureMiddleware to webhooks', () => {
      const applyMock = jest.fn().mockReturnThis();
      const forRoutesMock = jest.fn().mockReturnThis();
      const consumer = {
        apply: applyMock,
        forRoutes: forRoutesMock,
      } as unknown as MiddlewareConsumer;

      applyMock.mockImplementation(() => consumer);
      forRoutesMock.mockImplementation(() => consumer);

      const instance = new AppModule();
      instance.configure(consumer);

      expect(applyMock).toHaveBeenCalledWith(RateLimitMiddleware);
      expect(forRoutesMock).toHaveBeenCalledWith('*');

      expect(applyMock).toHaveBeenCalledWith(WebhookSignatureMiddleware);
      expect(forRoutesMock).toHaveBeenCalledWith('webhooks');
    });
  });
});