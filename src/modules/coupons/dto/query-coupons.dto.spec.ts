import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QueryCouponsDto } from './query-coupons.dto';

describe('QueryCouponsDto', () => {
  const createDto = (plain: Record<string, unknown>): QueryCouponsDto =>
    plainToInstance(QueryCouponsDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should validate when all fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBeUndefined();
    });

    it('should validate with valid pagination and boolean isActive', async () => {
      const dto = createDto({ page: 1, limit: 10, isActive: true });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
      expect(dto.isActive).toBe(true);
    });

    it('should accept the maximum page size boundary', async () => {
      const dto = createDto({ limit: 100 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.limit).toBe(100);
    });

    it('should transform string "true" into boolean true', async () => {
      const dto = createDto({ isActive: 'true' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBe(true);
    });

    it('should transform string "false" into boolean false', async () => {
      const dto = createDto({ isActive: 'false' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBe(false);
    });

    it('should transform empty string into undefined', async () => {
      const dto = createDto({ isActive: '' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBeUndefined();
    });

    it('should transform null into undefined', async () => {
      const dto = createDto({ isActive: null });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBeUndefined();
    });

    it('should coerce query-string pagination values into numbers', async () => {
      const dto = createDto({ page: '2', limit: '50' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });
  });

  describe('invalid input', () => {
    it('should reject a non-boolean isActive value', async () => {
      const dto = createDto({ isActive: 'yes' });

      const errors = await validate(dto);

      expect(getErrorProperties(errors)).toEqual(['isActive']);
    });

    it('should reject a numeric isActive value', async () => {
      const dto = createDto({ isActive: 1 });

      const errors = await validate(dto);

      expect(getErrorProperties(errors)).toEqual(['isActive']);
    });

    it('should reject page below the minimum', async () => {
      const dto = createDto({ page: 0 });

      const errors = await validate(dto);

      expect(getErrorProperties(errors)).toEqual(['page']);
    });

    it('should reject limit above the maximum', async () => {
      const dto = createDto({ limit: 101 });

      const errors = await validate(dto);

      expect(getErrorProperties(errors)).toEqual(['limit']);
    });

    it('should reject non-integer pagination values', async () => {
      const dto = createDto({ page: 1.5, limit: 'abc' });

      const errors = await validate(dto);

      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });
  });
});
