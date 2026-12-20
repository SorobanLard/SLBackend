import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DisputeStatus } from '@prisma/client';
import { DisputeQueryDto } from './dispute-query.dto';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';

describe('DisputeQueryDto', () => {
  const createDto = (plain: Record<string, unknown>): DisputeQueryDto =>
    plainToInstance(DisputeQueryDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should validate when all fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBeUndefined();
    });

    it('should validate with a valid status filter', async () => {
      const dto = createDto({ status: DisputeStatus.OPEN });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(DisputeStatus.OPEN);
    });

    it.each(Object.values(DisputeStatus))(
      'should accept every documented status value: %s',
      async (status) => {
        const dto = createDto({ status });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      },
    );

    it('should validate with status and pagination together', async () => {
      const dto = createDto({
        status: DisputeStatus.UNDER_REVIEW,
        page: 2,
        limit: 50,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(DisputeStatus.UNDER_REVIEW);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('should transform query-string pagination values into numbers', async () => {
      const dto = createDto({ page: '3', limit: '25' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(25);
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
    it('should fail validation when status is not a known enum value', async () => {
      const dto = createDto({ status: 'NOT_A_STATUS' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('status');
    });

    it('should fail validation when status is lowercase', async () => {
      const dto = createDto({ status: 'open' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('status');
    });

    it('should fail validation when status is a number', async () => {
      const dto = createDto({ status: 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('status');
    });

    it('should fail validation when page is below the minimum', async () => {
      const dto = createDto({ page: 0, status: DisputeStatus.OPEN });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should fail validation when limit exceeds the maximum', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE + 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should fail validation when pagination values are non-numeric', async () => {
      const dto = createDto({ page: 'abc', limit: 'xyz' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });
  });
});
