import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { forwardRef } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';

import { LessonsModule } from './lessons.module';
import { LessonsController } from './lessons.controller';
import { LessonsService } from './lessons.service';
import { DripScheduleService } from './drip-schedule.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';

describe('LessonsModule', () => {
  describe('module metadata', () => {
    it('should be defined', () => {
      expect(LessonsModule).toBeDefined();
    });

    it('should import ScheduleModule.forRoot(), NotificationsModule and a forwardRef to EnrollmentsModule', () => {
      const imports: any[] = Reflect.getMetadata('imports', LessonsModule) ?? [];

      expect(Array.isArray(imports)).toBe(true);

      const hasScheduleForRoot = imports.some(
        (imp) =>
          imp &&
          typeof imp === 'object' &&
          (imp.module === ScheduleModule ||
            imp.module?.name === 'ScheduleModule' ||
            imp === ScheduleModule),
      );
      expect(hasScheduleForRoot).toBe(true);

      const hasNotifications = imports.some(
        (imp) =>
          imp === NotificationsModule ||
          imp?.module === NotificationsModule ||
          imp?.forwardRef?.() === NotificationsModule,
      );
      expect(hasNotifications).toBe(true);

      const hasEnrollmentsForwardRef = imports.some((imp) => {
        if (!imp || typeof imp !== 'object') {
          return false;
        }
        if (imp === EnrollmentsModule) {
          return true;
        }
        if (typeof imp.forwardRef === 'function') {
          try {
            return imp.forwardRef() === EnrollmentsModule;
          } catch {
            return false;
          }
        }
        return false;
      });
      expect(hasEnrollmentsForwardRef).toBe(true);
    });

    it('should declare LessonsController', () => {
      const controllers: any[] = Reflect.getMetadata('controllers', LessonsModule) ?? [];

      expect(controllers).toContain(LessonsController);
    });

    it('should provide LessonsService and DripScheduleService', () => {
      const providers: any[] = Reflect.getMetadata('providers', LessonsModule) ?? [];

      const providerTokens = providers.map((p) => (typeof p === 'function' ? p : p?.provide));

      expect(providerTokens).toContain(LessonsService);
      expect(providerTokens).toContain(DripScheduleService);
    });

    it('should export LessonsService and DripScheduleService', () => {
      const exportsList: any[] = Reflect.getMetadata('exports', LessonsModule) ?? [];

      const exportTokens = exportsList.map((e) => (typeof e === 'function' ? e : e?.provide));

      expect(exportTokens).toContain(LessonsService);
      expect(exportTokens).toContain(DripScheduleService);
    });
  });

  describe('dependency resolution', () => {
    let moduleRef: TestingModule;

    const mockNotificationsModule = {
      module: NotificationsModule,
      providers: [],
      exports: [],
    };

    const mockEnrollmentsModule = {
      module: EnrollmentsModule,
      providers: [],
      exports: [],
    };

    const mockLessonsService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const mockDripScheduleService = {
      handleDrip: jest.fn(),
      scheduleDrip: jest.fn(),
    };

    beforeEach(async () => {
      moduleRef = await Test.createTestingModule({
        imports: [LessonsModule],
      })
        .overrideModule(NotificationsModule)
        .useModule(mockNotificationsModule as any)
        .overrideModule(EnrollmentsModule)
        .useModule(mockEnrollmentsModule as any)
        .overrideProvider(LessonsService)
        .useValue(mockLessonsService)
        .overrideProvider(DripScheduleService)
        .useValue(mockDripScheduleService)
        .compile();
    });

    afterEach(async () => {
      if (moduleRef) {
        await moduleRef.close();
      }
    });

    it('should compile the module successfully', () => {
      expect(moduleRef).toBeDefined();
    });

    it('should resolve LessonsController', () => {
      const controller = moduleRef.get(LessonsController, { strict: false });
      expect(controller).toBeDefined();
    });

    it('should resolve LessonsService', () => {
      const service = moduleRef.get(LessonsService, { strict: false });
      expect(service).toBe(mockLessonsService);
    });

    it('should resolve DripScheduleService', () => {
      const service = moduleRef.get(DripScheduleService, { strict: false });
      expect(service).toBe(mockDripScheduleService);
    });

    it('should resolve the forwardRef circular dependency with EnrollmentsModule', () => {
      const enrollments = moduleRef.get(EnrollmentsModule, { strict: false });
      expect(enrollments).toBeDefined();
    });
  });
});