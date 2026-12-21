import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { InstructorReportQueryDto } from './instructor-report-query.dto';

describe('InstructorReportQueryDto (Issue #585)', () => {
  const createDto = (plain: Record<string, unknown>): InstructorReportQueryDto =>
    plainToInstance(InstructorReportQueryDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty object — both fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.from).toBeUndefined();
      expect(dto.to).toBeUndefined();
    });

    it('accepts a valid ISO-8601 from value', async () => {
      const dto = createDto({ from: '2026-01-01T00:00:00.000Z' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.from).toBe('2026-01-01T00:00:00.000Z');
    });

    it('accepts a valid ISO-8601 to value', async () => {
      const dto = createDto({ to: '2026-06-30T23:59:59.999Z' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.to).toBe('2026-06-30T23:59:59.999Z');
    });

    it('accepts from and to together', async () => {
      const dto = createDto({
        from: '2026-01-01T00:00:00.000Z',
        to: '2026-06-30T23:59:59.999Z',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.from).toBe('2026-01-01T00:00:00.000Z');
      expect(dto.to).toBe('2026-06-30T23:59:59.999Z');
    });

    it('accepts from alone without to', async () => {
      const dto = createDto({ from: '2026-03-01T00:00:00.000Z' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.to).toBeUndefined();
    });

    it('accepts to alone without from', async () => {
      const dto = createDto({ to: '2026-03-31T23:59:59.999Z' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.from).toBeUndefined();
    });

    it('accepts a date-only ISO string for from', async () => {
      const dto = createDto({ from: '2026-01-01' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts a date-only ISO string for to', async () => {
      const dto = createDto({ to: '2026-12-31' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid input', () => {
    it('rejects a non-ISO string for from', async () => {
      expect(await getErrorProperties({ from: 'not-a-date' })).toContain('from');
    });

    it('rejects a non-ISO string for to', async () => {
      expect(await getErrorProperties({ to: 'not-a-date' })).toContain('to');
    });

    it('rejects a numeric value for from', async () => {
      expect(await getErrorProperties({ from: 20260101 })).toContain('from');
    });

    it('rejects a numeric value for to', async () => {
      expect(await getErrorProperties({ to: 20261231 })).toContain('to');
    });

    it('reports both properties when both are invalid', async () => {
      expect(
        await getErrorProperties({ from: 'bad', to: 'bad' }),
      ).toEqual(['from', 'to']);
    });
  });
});
