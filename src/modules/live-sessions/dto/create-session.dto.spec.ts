import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateSessionDto } from './create-session.dto';

describe('CreateSessionDto', () => {
  const validPayload = {
    courseId: 'course-123',
    title: 'Live Session Title',
    scheduledAt: '2026-01-15T10:30:00.000Z',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateSessionDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with required fields only', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with all optional fields provided', async () => {
      const errors = await validateDto({
        ...validPayload,
        description: 'Session description',
        durationMinutes: 60,
        capacity: 100,
        meetingUrl: 'https://meet.example.com/session-123',
      });

      expect(errors).toHaveLength(0);
    });

    it('passes with boundary values of 1 for durationMinutes and capacity', async () => {
      const errors = await validateDto({
        ...validPayload,
        durationMinutes: 1,
        capacity: 1,
      });

      expect(errors).toHaveLength(0);
    });
  });

  describe('required fields', () => {
    it('fails when courseId is missing', async () => {
      const { courseId, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when courseId is not a string', async () => {
      const errors = await validateDto({ ...validPayload, courseId: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when title is missing', async () => {
      const { title, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when title is not a string', async () => {
      const errors = await validateDto({ ...validPayload, title: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when scheduledAt is missing', async () => {
      const { scheduledAt, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('scheduledAt');
      expect(getConstraintProperties(errors)).toContain('isDateString');
    });

    it('fails when scheduledAt is not a valid ISO date string', async () => {
      const errors = await validateDto({
        ...validPayload,
        scheduledAt: 'not-a-date',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('scheduledAt');
      expect(getConstraintProperties(errors)).toContain('isDateString');
    });
  });

  describe('optional fields', () => {
    it('fails when description is not a string', async () => {
      const errors = await validateDto({ ...validPayload, description: 99 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when durationMinutes is not an integer', async () => {
      const errors = await validateDto({
        ...validPayload,
        durationMinutes: 1.5,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when durationMinutes is below the minimum of 1', async () => {
      const errors = await validateDto({
        ...validPayload,
        durationMinutes: 0,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when capacity is not an integer', async () => {
      const errors = await validateDto({ ...validPayload, capacity: '10' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('capacity');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when capacity is below the minimum of 1', async () => {
      const errors = await validateDto({ ...validPayload, capacity: 0 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('capacity');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when meetingUrl is not a valid URL', async () => {
      const errors = await validateDto({
        ...validPayload,
        meetingUrl: 'not-a-url',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('meetingUrl');
      expect(getConstraintProperties(errors)).toContain('isUrl');
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable after plainToInstance', () => {
      const payload = {
        ...validPayload,
        description: 'Session description',
        durationMinutes: 45,
        capacity: 25,
        meetingUrl: 'https://meet.example.com/session-123',
      };

      const dto = plainToInstance(CreateSessionDto, payload);

      expect(dto).toBeInstanceOf(CreateSessionDto);
      expect(dto).toEqual(payload);
    });
  });
});
