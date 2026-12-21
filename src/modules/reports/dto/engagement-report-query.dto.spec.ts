import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  EngagementReportQueryDto,
  EngagementScope,
} from './engagement-report-query.dto';

describe('EngagementReportQueryDto (Issue #584)', () => {
  const createDto = (plain: Record<string, unknown>): EngagementReportQueryDto =>
    plainToInstance(EngagementReportQueryDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('defaults', () => {
    it('accepts an empty object — all fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('defaults scope to PLATFORM', async () => {
      const dto = createDto({});

      expect(dto.scope).toBe(EngagementScope.PLATFORM);
    });

    it('defaults inactiveDays to 14', async () => {
      const dto = createDto({});

      expect(dto.inactiveDays).toBe(14);
    });
  });

  describe('scope field', () => {
    it('accepts PLATFORM scope', async () => {
      const dto = createDto({ scope: 'PLATFORM' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBe(EngagementScope.PLATFORM);
    });

    it('accepts STUDENT scope', async () => {
      const dto = createDto({ scope: 'STUDENT' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBe(EngagementScope.STUDENT);
    });

    it('accepts COURSE scope', async () => {
      const dto = createDto({ scope: 'COURSE' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBe(EngagementScope.COURSE);
    });

    it('rejects an unknown scope value', async () => {
      expect(await getErrorProperties({ scope: 'INVALID' })).toContain('scope');
    });
  });

  describe('studentId and courseId fields', () => {
    it('accepts a valid studentId string', async () => {
      const dto = createDto({ scope: 'STUDENT', studentId: 'user-abc-123' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.studentId).toBe('user-abc-123');
    });

    it('accepts a valid courseId string', async () => {
      const dto = createDto({ scope: 'COURSE', courseId: 'course-xyz-456' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('course-xyz-456');
    });

    it('leaves studentId undefined when omitted', async () => {
      const dto = createDto({});

      expect(dto.studentId).toBeUndefined();
    });

    it('leaves courseId undefined when omitted', async () => {
      const dto = createDto({});

      expect(dto.courseId).toBeUndefined();
    });
  });

  describe('from / to date fields', () => {
    it('accepts a valid ISO-8601 from date', async () => {
      const dto = createDto({ from: '2026-01-01T00:00:00.000Z' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.from).toBe('2026-01-01T00:00:00.000Z');
    });

    it('accepts a valid ISO-8601 to date', async () => {
      const dto = createDto({ to: '2026-08-01T00:00:00.000Z' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.to).toBe('2026-08-01T00:00:00.000Z');
    });

    it('accepts from and to together', async () => {
      const dto = createDto({
        from: '2026-01-01T00:00:00.000Z',
        to: '2026-08-01T00:00:00.000Z',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('rejects a non-ISO string for from', async () => {
      expect(await getErrorProperties({ from: 'not-a-date' })).toContain('from');
    });

    it('rejects a non-ISO string for to', async () => {
      expect(await getErrorProperties({ to: 'not-a-date' })).toContain('to');
    });

    it('leaves from and to undefined when omitted', async () => {
      const dto = createDto({});

      expect(dto.from).toBeUndefined();
      expect(dto.to).toBeUndefined();
    });
  });

  describe('inactiveDays field', () => {
    it('accepts the minimum boundary value of 1', async () => {
      const dto = createDto({ inactiveDays: 1 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.inactiveDays).toBe(1);
    });

    it('accepts the maximum boundary value of 365', async () => {
      const dto = createDto({ inactiveDays: 365 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.inactiveDays).toBe(365);
    });

    it('accepts a mid-range value', async () => {
      const dto = createDto({ inactiveDays: 30 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.inactiveDays).toBe(30);
    });

    it('transforms a string number to an integer', async () => {
      const dto = createDto({ inactiveDays: '7' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.inactiveDays).toBe(7);
    });

    it('rejects 0 (below minimum)', async () => {
      expect(await getErrorProperties({ inactiveDays: 0 })).toContain('inactiveDays');
    });

    it('rejects 366 (above maximum)', async () => {
      expect(await getErrorProperties({ inactiveDays: 366 })).toContain('inactiveDays');
    });

    it('rejects a non-numeric string', async () => {
      expect(await getErrorProperties({ inactiveDays: 'many' })).toContain('inactiveDays');
    });
  });

  describe('full valid payload', () => {
    it('accepts all fields populated together', async () => {
      const dto = createDto({
        scope: 'STUDENT',
        studentId: 'user-001',
        from: '2026-01-01T00:00:00.000Z',
        to: '2026-06-30T23:59:59.999Z',
        inactiveDays: 30,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBe(EngagementScope.STUDENT);
      expect(dto.studentId).toBe('user-001');
      expect(dto.from).toBe('2026-01-01T00:00:00.000Z');
      expect(dto.to).toBe('2026-06-30T23:59:59.999Z');
      expect(dto.inactiveDays).toBe(30);
    });
  });
});
