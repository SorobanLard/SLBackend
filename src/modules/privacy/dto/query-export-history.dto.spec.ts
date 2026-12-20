import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { QueryExportHistoryDto } from './query-export-history.dto';

describe('QueryExportHistoryDto', () => {
  const createDto = (plain: Record<string, unknown>): QueryExportHistoryDto =>
    plainToInstance(QueryExportHistoryDto, plain);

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

    it('should validate when optional fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('should validate when only page is provided', async () => {
      const dto = createDto({ page: 3 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBeUndefined();
    });

    it('should validate when only limit is provided', async () => {
      const dto = createDto({ limit: 25 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.limit).toBe(25);
      expect(dto.page).toBeUndefined();
    });

    it('should accept boundary values page=1 and limit=1', async () => {
      const dto = createDto({ page: 1, limit: 1 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(1);
    });

    it('should accept the maximum page size boundary', async () => {
      const dto = createDto({ page: 1, limit: MAX_PAGE_SIZE });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });

    it('should transform query-string values into numbers', async () => {
      const dto = createDto({ page: '2', limit: '50' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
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

    it('should fail validation when limit exceeds the maximum page size', async () => {
      const dto = createDto({ page: 1, limit: MAX_PAGE_SIZE + 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should fail validation when page or limit is not an integer', async () => {
      const dto = createDto({ page: 1.5, limit: 2.5 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });
  });
});
