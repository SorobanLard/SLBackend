import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RevenueReportQueryDto } from './revenue-report-query.dto';

describe('RevenueReportQueryDto (Issue #587)', () => {
  const createDto = (plain: Record<string, unknown>): RevenueReportQueryDto =>
    plainToInstance(RevenueReportQueryDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty object — all fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBeUndefined();
      expect(dto.endDate).toBeUndefined();
      expect(dto.instructorId).toBeUndefined();
      expect(dto.courseId).toBeUndefined();
      expect(dto.format).toBeUndefined();
    });

    it('accepts a valid ISO date string for startDate', async () => {
      const dto = createDto({ startDate: '2024-01-01' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBe('2024-01-01');
    });

    it('accepts a valid ISO date string for endDate', async () => {
      const dto = createDto({ endDate: '2024-12-31' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.endDate).toBe('2024-12-31');
    });

    it('accepts full ISO datetime strings for startDate and endDate', async () => {
      const dto = createDto({
        startDate: '2024-01-01T00:00:00.000Z',
        endDate: '2024-12-31T23:59:59.999Z',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts startDate and endDate together', async () => {
      const dto = createDto({
        startDate: '2024-06-01',
        endDate: '2024-06-30',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBe('2024-06-01');
      expect(dto.endDate).toBe('2024-06-30');
    });

    it('accepts an instructorId string', async () => {
      const dto = createDto({ instructorId: 'user-abc-123' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.instructorId).toBe('user-abc-123');
    });

    it('accepts a courseId string', async () => {
      const dto = createDto({ courseId: 'course-xyz-456' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('course-xyz-456');
    });

    it('accepts format "json"', async () => {
      const dto = createDto({ format: 'json' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.format).toBe('json');
    });

    it('accepts format "csv"', async () => {
      const dto = createDto({ format: 'csv' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.format).toBe('csv');
    });

    it('accepts all fields populated together', async () => {
      const dto = createDto({
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        instructorId: 'user-001',
        courseId: 'course-001',
        format: 'csv',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.instructorId).toBe('user-001');
      expect(dto.courseId).toBe('course-001');
      expect(dto.format).toBe('csv');
    });
  });

  describe('invalid input', () => {
    it('rejects a non-date string for startDate', async () => {
      expect(await getErrorProperties({ startDate: 'not-a-date' })).toContain('startDate');
    });

    it('rejects a non-date string for endDate', async () => {
      expect(await getErrorProperties({ endDate: 'not-a-date' })).toContain('endDate');
    });

    it('rejects a numeric startDate', async () => {
      expect(await getErrorProperties({ startDate: 20240101 })).toContain('startDate');
    });

    it('rejects a numeric endDate', async () => {
      expect(await getErrorProperties({ endDate: 20241231 })).toContain('endDate');
    });

    it('rejects an unsupported format value', async () => {
      expect(await getErrorProperties({ format: 'xml' })).toContain('format');
    });

    it('rejects a numeric format value', async () => {
      expect(await getErrorProperties({ format: 1 })).toContain('format');
    });

    it('reports both date properties when both are invalid', async () => {
      expect(
        await getErrorProperties({ startDate: 'bad', endDate: 'bad' }),
      ).toEqual(['endDate', 'startDate']);
    });
  });
});
