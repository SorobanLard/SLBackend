import { ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { EventsQueryDto } from './dto/events-query.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ROLES_KEY, RolesGuard } from '../../common/guards/roles.guard';

describe('EventsController', () => {
  let controller: EventsController;
  let service: { findAll: jest.Mock };

  beforeEach(async () => {
    service = { findAll: jest.fn() };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [{ provide: EventsService, useValue: service }],
    }).compile();
    controller = module.get(EventsController);
  });

  it('passes the query filters and pagination to the service and returns its result', async () => {
    const result = { data: [{ id: 'event-1' }], meta: { total: 1, page: 2, limit: 5 } };
    service.findAll.mockResolvedValue(result);
    const query = { courseId: 'course-1', page: 2, limit: 5 } as EventsQueryDto;

    await expect(controller.findAll(query)).resolves.toBe(result);
    expect(service.findAll).toHaveBeenCalledWith('course-1', 2, 5);
  });

  it('passes undefined values when optional query fields are omitted', () => {
    controller.findAll({} as EventsQueryDto);
    expect(service.findAll).toHaveBeenCalledWith(undefined, undefined, undefined);
  });

  it('declares JWT and role guards on the controller and ADMIN access on the route', () => {
    const reflector = new Reflector();
    expect(reflector.get('__guards__', EventsController)).toEqual([JwtAuthGuard, RolesGuard]);
    expect(reflector.get(ROLES_KEY, EventsController.prototype.findAll)).toEqual([UserRole.ADMIN]);
  });

  it('binds the EventsQueryDto to the route query parameter', () => {
    const types = Reflect.getMetadata('design:paramtypes', EventsController.prototype, 'findAll');
    expect(types[0]).toBe(EventsQueryDto);
  });

  it('rejects invalid pagination and non-string course filters through DTO validation', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });
    await expect(
      pipe.transform({ page: '0', limit: '101', courseId: 123 }, {
        type: 'query', metatype: EventsQueryDto,
      }),
    ).rejects.toThrow();
  });

  it('transforms valid pagination query strings into numbers', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });
    const transformed = await pipe.transform(
      { page: '2', limit: '10', courseId: 'course-1' },
      { type: 'query', metatype: EventsQueryDto },
    );
    expect(transformed).toEqual({ page: 2, limit: 10, courseId: 'course-1' });
  });
});
