import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LiveSessionStatus } from '@prisma/client';
import { UpdateSessionDto } from './update-session.dto';

describe('UpdateSessionDto', () => {
  const validPayload = {
    title: 'Intro to Soroban',
    description: 'A live walkthrough of Soroban contracts',
    scheduledAt: '2026-12-23T15:00:00.000Z',
    durationMinutes: 60,
    capacity: 100,
    meetingUrl: 'https://meet.example.com/abc-defg-hij',
    status: LiveSessionStatus.SCHEDULED,
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(UpdateSessionDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with all fields provided', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with an empty payload since every field is optional', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(0);
    });

    it('passes with each field individually', async () => {
      for (const [key, value] of Object.entries(validPayload)) {
        const errors = await validateDto({ [key]: value });

        expect(errors).toHaveLength(0);
      }
    });

    it('passes for every LiveSessionStatus value', async () => {
      for (const status of Object.values(LiveSessionStatus)) {
        const errors = await validateDto({ status });

        expect(errors).toHaveLength(0);
      }
    });

    it('passes with boundary values of 1 for durationMinutes and capacity', async () => {
      const errors = await validateDto({ durationMinutes: 1, capacity: 1 });

      expect(errors).toHaveLength(0);
    });

    it('keeps provided values unchanged after transformation', async () => {
      const dto = plainToInstance(UpdateSessionDto, validPayload);

      expect(dto).toBeInstanceOf(UpdateSessionDto);
      expect(dto.title).toBe(validPayload.title);
      expect(dto.description).toBe(validPayload.description);
      expect(dto.scheduledAt).toBe(validPayload.scheduledAt);
      expect(dto.durationMinutes).toBe(60);
      expect(dto.capacity).toBe(100);
      expect(dto.meetingUrl).toBe(validPayload.meetingUrl);
      expect(dto.status).toBe(LiveSessionStatus.SCHEDULED);
    });
  });

  describe('invalid payloads', () => {
    it('rejects a non-string title', async () => {
      const errors = await validateDto({ title: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('rejects a non-string description', async () => {
      const errors = await validateDto({ description: { text: 'nope' } });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('rejects a malformed scheduledAt', async () => {
      const errors = await validateDto({ scheduledAt: 'not-a-date' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('scheduledAt');
      expect(getConstraintProperties(errors)).toContain('isDateString');
    });

    it('rejects a non-integer durationMinutes', async () => {
      const errors = await validateDto({ durationMinutes: 1.5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('rejects durationMinutes below the minimum of 1', async () => {
      const errors = await validateDto({ durationMinutes: 0 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('rejects a non-integer capacity', async () => {
      const errors = await validateDto({ capacity: '100' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('capacity');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('rejects capacity below the minimum of 1', async () => {
      const errors = await validateDto({ capacity: -5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('capacity');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('rejects a malformed meetingUrl', async () => {
      const errors = await validateDto({ meetingUrl: 'not-a-url' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('meetingUrl');
      expect(getConstraintProperties(errors)).toContain('isUrl');
    });

    it('rejects an unknown status', async () => {
      const errors = await validateDto({ status: 'ARCHIVED' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('status');
      expect(getConstraintProperties(errors)).toContain('isEnum');
    });
  });
});
