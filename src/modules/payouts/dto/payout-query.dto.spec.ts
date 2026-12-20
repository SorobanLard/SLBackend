import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PayoutStatus } from '@prisma/client';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { PayoutQueryDto } from './payout-query.dto';

describe('PayoutQueryDto', () => {
  const createDto = (plain: Record<string, unknown>): PayoutQueryDto =>
    plainToInstance(PayoutQueryDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should validate when all optional fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBeUndefined();
      expect(dto.startDate).toBeUndefined();
      expect(dto.endDate).toBeUndefined();
    });

    it('should validate a representative payload with all fields', async () => {
      const dto = createDto({
        status: PayoutStatus.PENDING,
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-01-31T23:59:59.999Z',
        page: 1,
        limit: 20,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(PayoutStatus.PENDING);
      expect(dto.startDate).toBe('2026-01-01T00:00:00.000Z');
      expect(dto.endDate).toBe('2026-01-31T23:59:59.999Z');
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(20);
    });

    it.each(Object.values(PayoutStatus))(
      'should accept every PayoutStatus value (%s)',
      async (status) => {
        const dto = createDto({ status });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      },
    );

    it('should accept date-only ISO strings for startDate and endDate', async () => {
      const dto = createDto({ startDate: '2026-01-01', endDate: '2026-12-31' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBe('2026-01-01');
      expect(dto.endDate).toBe('2026-12-31');
    });

    it('should accept only startDate', async () => {
      const dto = createDto({ startDate: '2026-01-01T00:00:00.000Z' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.endDate).toBeUndefined();
    });

    it('should accept only endDate', async () => {
      const dto = createDto({ endDate: '2026-01-31T23:59:59.999Z' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBeUndefined();
    });

    it('should transform query-string page and limit into numbers', async () => {
      const dto = createDto({ page: '2', limit: '50' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('should accept the documented pagination boundaries', async () => {
      const dto = createDto({ page: 1, limit: MAX_PAGE_SIZE });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });
  });

  describe('invalid input', () => {
    it('should reject an unknown status', async () => {
      const dto = createDto({ status: 'NOT_A_STATUS' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('status');
    });

    it('should reject a lowercase status', async () => {
      const dto = createDto({ status: 'pending' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('status');
    });

    it('should reject a non-string status', async () => {
      const dto = createDto({ status: 123 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('status');
    });

    it('should reject a malformed startDate', async () => {
      const dto = createDto({ startDate: 'not-a-date' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('startDate');
    });

    it('should reject a malformed endDate', async () => {
      const dto = createDto({ endDate: '2026-13-45' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('endDate');
    });

    it('should reject a non-string startDate', async () => {
      const dto = createDto({ startDate: 20260101 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('startDate');
    });

    it('should reject page below the documented minimum', async () => {
      const dto = createDto({ page: 0 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should reject limit above the documented maximum', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE + 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should reject non-numeric pagination values', async () => {
      const dto = createDto({ page: 'abc', limit: 'xyz' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });
  });
});
