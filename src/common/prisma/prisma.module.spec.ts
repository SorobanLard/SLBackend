import { Global, Module } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from './prisma.module';
import { PrismaService } from './prisma.service';

describe('PrismaModule', () => {
  describe('module metadata', () => {
    it('should be decorated with @Global', () => {
      const isGlobal = Reflect.getMetadata('__module:global__', PrismaModule);
      expect(isGlobal).toBe(true);
    });

    it('should register PrismaService as a provider', () => {
      const providers = Reflect.getMetadata('providers', PrismaModule) as unknown[];
      expect(providers).toBeDefined();
      expect(providers).toContain(PrismaService);
    });

    it('should export PrismaService', () => {
      const exports = Reflect.getMetadata('exports', PrismaModule) as unknown[];
      expect(exports).toBeDefined();
      expect(exports).toContain(PrismaService);
    });

    it('should be decorated as a NestJS module', () => {
      const moduleMetadata = Reflect.getMetadata('__module:module__', PrismaModule);
      expect(moduleMetadata).toBe(true);
      expect(Global).toBeDefined();
      expect(Module).toBeDefined();
    });
  });

  describe('dependency resolution', () => {
    let moduleRef: TestingModule;
    const mockPrismaService = {
      $connect: jest.fn(),
      $disconnect: jest.fn(),
      $on: jest.fn(),
      onModuleInit: jest.fn(),
      onModuleDestroy: jest.fn(),
    };

    beforeEach(async () => {
      moduleRef = await Test.createTestingModule({
        imports: [PrismaModule],
      })
        .overrideProvider(PrismaService)
        .useValue(mockPrismaService)
        .compile();
    });

    afterEach(async () => {
      await moduleRef?.close();
      jest.clearAllMocks();
    });

    it('should resolve PrismaService from the module', () => {
      const prismaService = moduleRef.get(PrismaService);
      expect(prismaService).toBeDefined();
      expect(prismaService).toBe(mockPrismaService);
    });

    it('should resolve PrismaService as a singleton within the module', () => {
      const first = moduleRef.get(PrismaService);
      const second = moduleRef.get(PrismaService);
      expect(first).toBe(second);
    });
  });

  describe('configuration validation', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      jest.resetModules();
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      process.env = originalEnv;
      jest.clearAllMocks();
    });

    it('should throw when DATABASE_URL is missing', () => {
      delete process.env.DATABASE_URL;

      expect(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PrismaService: FreshPrismaService } = require('./prisma.service');
        new FreshPrismaService();
      }).toThrow();
    });

    it('should throw when DATABASE_URL is invalid', () => {
      process.env.DATABASE_URL = 'not-a-valid-url';

      expect(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PrismaService: FreshPrismaService } = require('./prisma.service');
        new FreshPrismaService();
      }).toThrow();
    });

    it('should throw when PRISMA_CONNECTION_LIMIT is invalid', () => {
      process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
      process.env.PRISMA_CONNECTION_LIMIT = 'not-a-number';

      expect(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PrismaService: FreshPrismaService } = require('./prisma.service');
        new FreshPrismaService();
      }).toThrow();
    });

    it('should throw when PRISMA_POOL_TIMEOUT_SECONDS is invalid', () => {
      process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
      process.env.PRISMA_POOL_TIMEOUT_SECONDS = 'not-a-number';

      expect(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PrismaService: FreshPrismaService } = require('./prisma.service');
        new FreshPrismaService();
      }).toThrow();
    });

    it('should throw when PRISMA_CONNECTION_LIMIT is negative', () => {
      process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
      process.env.PRISMA_CONNECTION_LIMIT = '-1';

      expect(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PrismaService: FreshPrismaService } = require('./prisma.service');
        new FreshPrismaService();
      }).toThrow();
    });

    it('should throw when PRISMA_POOL_TIMEOUT_SECONDS is negative', () => {
      process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
      process.env.PRISMA_POOL_TIMEOUT_SECONDS = '-5';

      expect(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PrismaService: FreshPrismaService } = require('./prisma.service');
        new FreshPrismaService();
      }).toThrow();
    });
  });
});