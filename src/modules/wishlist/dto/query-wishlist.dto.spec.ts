import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  MAX_PAGE_SIZE,
  PaginationQueryDto,
} from '../../../common/dto/pagination-query.dto';
import { QueryWishlistDto } from './query-wishlist.dto';

describe('QueryWishlistDto', () => {
  const createDto = (plain: Record<string, unknown>): QueryWishlistDto =>
    plainToInstance(QueryWishlistDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should extend the shared PaginationQueryDto', () => {
      expect(createDto({})).toBeInstanceOf(PaginationQueryDto);
    });

    it('should validate when all optional fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('should validate with a valid page and limit', async () => {
      const dto = createDto({ page: 2, limit: 25 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(25);
    });

    it('should accept the documented boundary values for page and limit', async () => {
      const dto = createDto({ page: 1, limit: MAX_PAGE_SIZE });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });
  });

  describe('query-string transformation', () => {
    it('should transform numeric strings for page and limit into numbers', async () => {
      const dto = createDto({ page: '3', limit: '50' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(50);
    });

    it('should treat an empty string as undefined for optional fields', async () => {
      const dto = createDto({ page: '', limit: '' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('should treat null as undefined for optional fields', async () => {
      const dto = createDto({ page: null, limit: null });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });
  });

  describe('invalid input', () => {
    it('should reject page below the minimum boundary', async () => {
      const dto = createDto({ page: 0 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should reject limit below the minimum boundary', async () => {
      const dto = createDto({ limit: 0 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should reject limit above the maximum boundary', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE + 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should reject non-integer page and limit values', async () => {
      const dto = createDto({ page: 1.5, limit: 10.5 });

      const errors = await validate(dto);

      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });

    it('should reject non-numeric page and limit values', async () => {
      const dto = createDto({ page: 'abc', limit: 'xyz' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });
  });
});
