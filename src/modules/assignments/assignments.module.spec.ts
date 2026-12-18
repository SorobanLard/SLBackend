import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { AssignmentsModule } from './assignments.module';
import { AssignmentsController } from './assignments.controller';
import { AssignmentsService } from './assignments.service';
import { NotificationsModule } from '../notifications/notifications.module';

describe('AssignmentsModule', () => {
  describe('module metadata', () => {
    it('should be defined', () => {
      expect(AssignmentsModule).toBeDefined();
    });

    it('should include NotificationsModule in imports', () => {
      const imports = Reflect.getMetadata('imports', AssignmentsModule) || [];
      expect(imports).toContain(NotificationsModule);
    });

    it('should include AssignmentsController in controllers', () => {
      const controllers =
        Reflect.getMetadata('controllers', AssignmentsModule) || [];
      expect(controllers).toContain(AssignmentsController);
    });

    it('should include AssignmentsService in providers', () => {
      const providers = Reflect.getMetadata('providers', AssignmentsModule) || [];
      expect(providers).toContain(AssignmentsService);
    });

    it('should include AssignmentsService in exports', () => {
      const exports = Reflect.getMetadata('exports', AssignmentsModule) || [];
      expect(exports).toContain(AssignmentsService);
    });
  });

  describe('dependency resolution', () => {
    let moduleRef: TestingModule;

    beforeEach(async () => {
      moduleRef = await Test.createTestingModule({
        imports: [AssignmentsModule],
      })
        .overrideModule(NotificationsModule)
        .useModule(
          class MockNotificationsModule {
            static readonly module = NotificationsModule;
          },
        )
        .overrideProvider(AssignmentsService)
        .useValue({
          createSubmission: jest.fn(),
          listSubmissions: jest.fn(),
          reviewSubmission: jest.fn(),
        })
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

    it('should resolve AssignmentsController', () => {
      const controller = moduleRef.get(AssignmentsController, {
        strict: false,
      });
      expect(controller).toBeDefined();
    });

    it('should resolve AssignmentsService', () => {
      const service = moduleRef.get(AssignmentsService, { strict: false });
      expect(service).toBeDefined();
    });

    it('should resolve Reflector', () => {
      const reflector = moduleRef.get(Reflector, { strict: false });
      expect(reflector).toBeDefined();
    });
  });
});