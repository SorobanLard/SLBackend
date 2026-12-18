import { Test, TestingModule } from '@nestjs/testing';
import { EventsModule } from './events.module';
import { EventsService } from './events.service';
import { EventsController } from './events.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { CoursesModule } from '../courses/courses.module';
import { PrismaService } from '../../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';
import { getQueueToken } from '@nestjs/bull';
import { SchedulerRegistry } from '@nestjs/schedule';

describe('EventsModule', () => {
  let moduleRef: TestingModule;

  const mockPrismaService = {
    event: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockStellarService = {
    getEvents: jest.fn(),
    getLatestLedger: jest.fn(),
    getContractEvents: jest.fn(),
  };

  const mockQueue = {
    add: jest.fn(),
    process: jest.fn(),
    on: jest.fn(),
  };

  const mockSchedulerRegistry = {
    addInterval: jest.fn(),
    deleteInterval: jest.fn(),
    getIntervals: jest.fn().mockReturnValue([]),
  };

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [EventsModule],
    })
      .overrideModule(NotificationsModule)
      .useModule(
        class MockNotificationsModule {},
      )
      .overrideModule(EnrollmentsModule)
      .useModule(class MockEnrollmentsModule {})
      .overrideModule(CoursesModule)
      .useModule(class MockCoursesModule {})
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(StellarService)
      .useValue(mockStellarService)
      .overrideProvider(getQueueToken('events'))
      .useValue(mockQueue)
      .overrideProvider(SchedulerRegistry)
      .useValue(mockSchedulerRegistry)
      .compile();
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(EventsModule).toBeDefined();
  });

  it('should compile the module', async () => {
    expect(moduleRef).toBeDefined();
  });

  it('should resolve EventsService', () => {
    const service = moduleRef.get(EventsService);
    expect(service).toBeDefined();
    expect(service).toBeInstanceOf(EventsService);
  });

  it('should resolve EventsController', () => {
    const controller = moduleRef.get(EventsController);
    expect(controller).toBeDefined();
    expect(controller).toBeInstanceOf(EventsController);
  });

  describe('module metadata', () => {
    const imports: any[] = Reflect.getMetadata('imports', EventsModule) || [];
    const providers: any[] = Reflect.getMetadata('providers', EventsModule) || [];
    const controllers: any[] =
      Reflect.getMetadata('controllers', EventsModule) || [];
    const exports: any[] = Reflect.getMetadata('exports', EventsModule) || [];

    it('should declare expected imports', () => {
      expect(imports).toEqual(
        expect.arrayContaining([
          NotificationsModule,
          EnrollmentsModule,
          CoursesModule,
        ]),
      );
    });

    it('should declare expected providers', () => {
      expect(providers).toEqual(
        expect.arrayContaining([EventsService, PrismaService, StellarService]),
      );
    });

    it('should declare expected controllers', () => {
      expect(controllers).toEqual(expect.arrayContaining([EventsController]));
    });

    it('should declare expected exports', () => {
      expect(exports).toEqual(expect.arrayContaining([EventsService]));
    });
  });
});