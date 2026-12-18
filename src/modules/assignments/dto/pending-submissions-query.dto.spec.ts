import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PendingSubmissionsQueryDto } from './pending-submissions-query.dto';

describe('PendingSubmissionsQueryDto', () => {
  const createDto = (plain: Record<string, unknown>): PendingSubmissionsQueryDto =>
    plainToInstance(PendingSubmissionsQueryDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should validate with valid page and limit values', async () => {
      const dto = createDto({ page: 1, limit: 10 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
    });

    it('should validate when optional fields are omitted and use inherited defaults', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBeDefined();
      expect(dto.limit).toBeDefined();
      expect(typeof dto.page).toBe('number');
      expect(typeof dto.limit).toBe('number');
    });

    it('should validate when only page is provided', async () => {
      const dto = createDto({ page: 2 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBeDefined();
    });

    it('should validate when only limit is provided', async () => {
      const dto = createDto({ limit: 25 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.limit).toBe(25);
      expect(dto.page).toBeDefined();
    });
  });

  describe('invalid input', () => {
    it('should fail validation when page is non-numeric', async () => {
      const dto = createDto({ page: 'abc', limit: 10 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should fail validation when limit is non-numeric', async () => {
      const dto = createDto({ page: 1, limit: 'xyz' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should fail validation when page is negative', async () => {
      const dto = createDto({ page: -1, limit: 10 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should fail validation when limit is negative', async () => {
      const dto = createDto({ page: 1, limit: -5 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should fail validation when page is zero', async () => {
      const dto = createDto({ page: 0, limit: 10 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should fail validation when limit is zero', async () => {
      const dto = createDto({ page: 1, limit: 0 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should fail validation when page exceeds upper bound', async () => {
      const dto = createDto({ page: Number.MAX_SAFE_INTEGER, limit: 10 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should fail validation when limit exceeds upper bound', async () => {
      const dto = createDto({ page: 1, limit: 100000 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should report both page and limit errors deterministically', async () => {
      const dto = createDto({ page: -1, limit: -1 });

      const errors = await validate(dto);

      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });
  });

  describe('edge cases', () => {
    it('should accept boundary value page = 1', async () => {
      const dto = createDto({ page: 1, limit: 1 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(1);
    });

    it('should transform numeric string query values to numbers', async () => {
      const dto = createDto({ page: '3', limit: '20' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(20);
      expect(typeof dto.page).toBe('number');
      expect(typeof dto.limit).toBe('number');
    });

    it('should reject non-numeric string query values after transformation', async () => {
      const dto = createDto({ page: 'not-a-number', limit: '10' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should ignore unknown extra fields by default', async () => {
      const dto = createDto({ page: 1, limit: 10, unknownField: 'ignored' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect((dto as unknown as Record<string, unknown>).unknownField).toBeUndefined();
    });

    it('should handle floating point values deterministically', async () => {
      const dto = createDto({ page: 1.5, limit: 10 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should handle null values deterministically', async () => {
      const dto = createDto({ page: null, limit: null });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
      expect(getErrorProperties(errors)).toContain('limit');
    });
  });
});