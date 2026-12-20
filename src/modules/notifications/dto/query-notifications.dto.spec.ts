import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { QueryNotificationsDto } from './query-notifications.dto';

describe('QueryNotificationsDto', () => {
  const createDto = (plain: Record<string, unknown>): QueryNotificationsDto =>
    plainToInstance(QueryNotificationsDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should validate when all optional fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.unreadOnly).toBeUndefined();
    });

    it('should validate with a valid page, limit and unreadOnly boolean', async () => {
      const dto = createDto({ page: 2, limit: 25, unreadOnly: true });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(25);
      expect(dto.unreadOnly).toBe(true);
    });

    it('should accept the documented boundary values for page and limit', async () => {
      const dto = createDto({ page: 1, limit: MAX_PAGE_SIZE });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });
  });

  describe('unreadOnly transformation', () => {
    it('should transform the string "true" into boolean true', async () => {
      const dto = createDto({ unreadOnly: 'true' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.unreadOnly).toBe(true);
    });

    it('should transform the string "false" into boolean false', async () => {
      const dto = createDto({ unreadOnly: 'false' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.unreadOnly).toBe(false);
    });

    it('should keep boolean false as false', async () => {
      const dto = createDto({ unreadOnly: false });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.unreadOnly).toBe(false);
    });

    it('should treat an empty string as undefined', async () => {
      const dto = createDto({ unreadOnly: '' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.unreadOnly).toBeUndefined();
    });

    it('should treat null as undefined', async () => {
      const dto = createDto({ unreadOnly: null });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.unreadOnly).toBeUndefined();
    });
  });

  describe('invalid input', () => {
    it('should reject a malformed unreadOnly value', async () => {
      const dto = createDto({ unreadOnly: 'yes' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('unreadOnly');
    });

    it('should reject a numeric unreadOnly value', async () => {
      const dto = createDto({ unreadOnly: 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('unreadOnly');
    });

    it('should reject page below the minimum boundary', async () => {
      const dto = createDto({ page: 0 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should reject limit above the maximum boundary', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE + 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should reject non-numeric page and limit values', async () => {
      const dto = createDto({ page: 'abc', limit: 'xyz' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toEqual(['limit', 'page']);
    });
  });
});
