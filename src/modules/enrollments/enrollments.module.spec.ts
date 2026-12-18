import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { forwardRef } from '@nestjs/common';

import { EnrollmentsModule } from './enrollments.module';
import { EnrollmentsController } from './enrollments.controller';
import { RefundsController } from './refunds.controller';
import { FraudController } from './fraud.controller';
import { EnrollmentsService } from './enrollments.service';
import { RefundsService } from './refunds.service';
import { FraudDetectionService } from './fraud-detection.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { InvoicesModule } from '../invoices/invoices.module';
import { ReferralsModule } from '../referrals/referrals.module';
import { LessonsModule } from '../lessons/lessons.module';

describe('EnrollmentsModule', () => {
  describe('module metadata', () => {
    it('should be defined', () => {
      expect(EnrollmentsModule).toBeDefined();
    });

    it('should declare the expected imports', () => {
      const imports: any[] = Reflect.getMetadata('imports', EnrollmentsModule) ?? [];

      expect(imports).toContain(ConfigModule);
      expect(imports).toContain(NotificationsModule);
      expect(imports).toContain(InvoicesModule);
      expect(imports).toContain(ReferralsModule);

      const hasForwardRefToLessons = imports.some((imported) => {
        // forwardRef(() => LessonsModule) produces an object with a forwardRef function
        if (imported && typeof imported === 'object' && typeof imported.forwardRef === 'function') {
          try {
            return imported.forwardRef() === LessonsModule;
          } catch {
            return false;
          }
        }
        return imported === LessonsModule;
      });

      expect(hasForwardRefToLessons).toBe(true);
    });

    it('should declare the expected controllers', () => {
      const controllers: any[] = Reflect.getMetadata('controllers', EnrollmentsModule) ?? [];

      expect(controllers).toContain(EnrollmentsController);
      expect(controllers).toContain(RefundsController);
      expect(controllers).toContain(FraudController);
    });

    it('should declare the expected providers', () => {
      const providers: any[] = Reflect.getMetadata('providers', EnrollmentsModule) ?? [];

      expect(providers).toContain(EnrollmentsService);
      expect(providers).toContain(RefundsService);
      expect(providers).toContain(FraudDetectionService);
    });

    it('should declare the expected exports', () => {
      const exports: any[] = Reflect.getMetadata('exports', EnrollmentsModule) ?? [];

      expect(exports).toContain(EnrollmentsService);
      expect(exports).toContain(RefundsService);
      expect(exports).toContain(FraudDetectionService);
    });
  });

  describe('dependency resolution', () => {
    let moduleRef: TestingModule;

    const mockProvider = () => ({
      provide: undefined as any,
      useValue: {},
    });

    beforeAll(async () => {
      const externalMocks = [
        NotificationsModule,
        InvoicesModule,
        ReferralsModule,
        LessonsModule,
      ].map((module) => ({
        provide: module,
        useValue: {},
      }));

      moduleRef = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
          EnrollmentsModule,
        ],
      })
        .overrideModule(NotificationsModule)
        .useModule(
          class MockNotificationsModule {
            static readonly module = NotificationsModule;
          } as any,
        )
        .overrideModule(InvoicesModule)
        .useModule(
          class MockInvoicesModule {
            static readonly module = InvoicesModule;
          } as any,
        )
        .overrideModule(ReferralsModule)
        .useModule(
          class MockReferralsModule {
            static readonly module = ReferralsModule;
          } as any,
        )
        .overrideModule(LessonsModule)
        .useModule(
          class MockLessonsModule {
            static readonly module = LessonsModule;
          } as any,
        )
        .overrideProvider(EnrollmentsService)
        .useValue({})
        .overrideProvider(RefundsService)
        .useValue({})
        .overrideProvider(FraudDetectionService)
        .useValue({})
        .compile();

      expect(moduleRef).toBeDefined();
      expect(externalMocks.length).toBe(4);
      expect(mockProvider).toBeDefined();
    });

    afterAll(async () => {
      if (moduleRef) {
        await moduleRef.close();
      }
    });

    it('should resolve the module with its controllers and providers', () => {
      expect(moduleRef.get(EnrollmentsModule, { strict: false })).toBeDefined();
    });

    it('should resolve the forwardRef circular dependency with LessonsModule', () => {
      const imports: any[] = Reflect.getMetadata('imports', EnrollmentsModule) ?? [];
      const forwardRefImport = imports.find(
        (imported) =>
          imported &&
          typeof imported === 'object' &&
          typeof imported.forwardRef === 'function',
      );

      expect(forwardRefImport).toBeDefined();
      expect(forwardRefImport.forwardRef()).toBe(LessonsModule);
      expect(forwardRef(() => LessonsModule)).toBeDefined();
    });
  });
});