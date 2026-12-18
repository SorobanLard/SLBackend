import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { getQueueToken } from '@nestjs/bull';
import { CoursesModule } from './courses.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FeeCalculatorModule } from '../fee-calculator/fee-calculator.module';
import { SearchModule } from '../search/search.module';
import { SearchController } from './controllers/search.controller';
import { CourseAutosaveController } from './controllers/course-autosave.controller';
import { CoursesController } from './controllers/courses.controller';
import { RecommendationsController } from './controllers/recommendations.controller';
import { CoursesService } from './services/courses.service';
import { CourseAutosaveService } from './services/course-autosave.service';
import { RecommendationsService } from './services/recommendations.service';
import { SearchService } from '../search/search.service';
import { PrismaService } from '../../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';

describe('CoursesModule', () => {
  describe('module metadata', () => {
    it('should be defined', () => {
      expect(CoursesModule).toBeDefined();
    });

    it('should import NotificationsModule, FeeCalculatorModule and SearchModule', () => {
      const imports = Reflect.getMetadata('imports', CoursesModule) ?? [];

      expect(imports).toEqual(
        expect.arrayContaining([
          NotificationsModule,
          FeeCalculatorModule,
          SearchModule,
        ]),
      );
    });

    it('should declare the expected controllers', () => {
      const controllers = Reflect.getMetadata('controllers', CoursesModule) ?? [];

      expect(controllers).toEqual(
        expect.arrayContaining([
          SearchController,
          CourseAutosaveController,
          CoursesController,
          RecommendationsController,
        ]),
      );
    });

    it('should declare the expected providers', () => {
      const providers = Reflect.getMetadata('providers', CoursesModule) ?? [];

      expect(providers).toEqual(
        expect.arrayContaining([
          CoursesService,
          CourseAutosaveService,
          RecommendationsService,
          SearchService,
        ]),
      );
    });

    it('should export the expected providers', () => {
      const exports = Reflect.getMetadata('exports', CoursesModule) ?? [];

      expect(exports).toEqual(
        expect.arrayContaining([
          CoursesService,
          CourseAutosaveService,
          RecommendationsService,
          SearchService,
        ]),
      );
    });
  });

  describe('dependency resolution', () => {
    let moduleRef: TestingModule;

    const mockPrismaService = {
      course: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      courseAutosave: {
        findFirst: jest.fn(),
        upsert: jest.fn(),
        deleteMany: jest.fn(),
      },
      review: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn(),
      $connect: jest.fn(),
      $disconnect: jest.fn(),
    };

    const mockStellarService = {
      createEscrow: jest.fn(),
      releaseEscrow: jest.fn(),
      refundEscrow: jest.fn(),
      getAccountBalance: jest.fn(),
      verifyTransaction: jest.fn(),
    };

    const mockQueue = {
      add: jest.fn(),
      process: jest.fn(),
      on: jest.fn(),
      close: jest.fn(),
    };

    beforeEach(async () => {
      moduleRef = await Test.createTestingModule({
        imports: [CoursesModule],
      })
        .overrideProvider(PrismaService)
        .useValue(mockPrismaService)
        .overrideProvider(StellarService)
        .useValue(mockStellarService)
        .overrideProvider(getQueueToken('notifications'))
        .useValue(mockQueue)
        .overrideProvider(getQueueToken('search'))
        .useValue(mockQueue)
        .overrideProvider(getQueueToken('courses'))
        .useValue(mockQueue)
        .overrideProvider(Reflector)
        .useValue(new Reflector())
        .compile();
    });

    afterEach(async () => {
      if (moduleRef) {
        await moduleRef.close();
      }
      jest.clearAllMocks();
    });

    it('should compile the module without errors', () => {
      expect(moduleRef).toBeDefined();
    });

    it('should resolve CoursesService', () => {
      expect(moduleRef.get(CoursesService)).toBeDefined();
    });

    it('should resolve CourseAutosaveService', () => {
      expect(moduleRef.get(CourseAutosaveService)).toBeDefined();
    });

    it('should resolve RecommendationsService', () => {
      expect(moduleRef.get(RecommendationsService)).toBeDefined();
    });

    it('should resolve SearchService', () => {
      expect(moduleRef.get(SearchService)).toBeDefined();
    });

    it('should resolve all declared controllers', () => {
      expect(moduleRef.get(SearchController)).toBeDefined();
      expect(moduleRef.get(CourseAutosaveController)).toBeDefined();
      expect(moduleRef.get(CoursesController)).toBeDefined();
      expect(moduleRef.get(RecommendationsController)).toBeDefined();
    });
  });
});