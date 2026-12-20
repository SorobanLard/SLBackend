import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { KycStatus } from '@prisma/client';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { QueryKycDto } from './query-kyc.dto';

describe('QueryKycDto', () => {
  const createDto = (plain: Record<string, unknown>): QueryKycDto =>
    plainToInstance(QueryKycDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should validate when all optional fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBeUndefined();
    });

    it.each(Object.values(KycStatus))(
      'should validate with status %s',
      async (status) => {
        const dto = createDto({ status });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      },
    );

    it('should validate with status and pagination values', async () => {
      const dto = createDto({ status: KycStatus.PENDING, page: 2, limit: 50 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(KycStatus.PENDING);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('should transform query-string pagination values into numbers', async () => {
      const dto = createDto({ status: KycStatus.APPROVED, page: '3', limit: '25' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(25);
    });

    it('should accept documented boundary pagination values', async () => {
      const dto = createDto({ page: 1, limit: MAX_PAGE_SIZE });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });
  });

  describe('invalid input', () => {
    it('should fail validation when status is not a KycStatus value', async () => {
      const dto = createDto({ status: 'UNKNOWN' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('status');
    });

    it('should fail validation when status is lowercase', async () => {
      const dto = createDto({ status: 'pending' });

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
      const dto = createDto({ page: 0 });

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
