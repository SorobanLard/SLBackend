import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { EventsQueryDto } from './events-query.dto';

describe('EventsQueryDto', () => {
  const createDto = (plain: Record<string, unknown>): EventsQueryDto =>
    plainToInstance(EventsQueryDto, plain);

  const getErrorProperties = (errors: { property: string }[]): string[] =>
    errors.map((error) => error.property).sort();

  describe('success path', () => {
    it('should validate with a valid courseId and pagination values', async () => {
      const dto = createDto({ courseId: 'course-123', page: 1, limit: 10 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('course-123');
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);
    });

    it('should validate when optional fields are omitted', async () => {
      const dto = createDto({});

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBeUndefined();
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('should validate when only courseId is provided', async () => {
      const dto = createDto({ courseId: 'abc' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('abc');
    });

    it('should transform query-string pagination values into numbers', async () => {
      const dto = createDto({ courseId: 'abc', page: '2', limit: '50' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });
  });

  describe('boundary values', () => {
    it('should accept the minimum page and limit of 1', async () => {
      const dto = createDto({ page: 1, limit: 1 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(1);
    });

    it('should accept the maximum limit of MAX_PAGE_SIZE', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });

    it('should reject a limit above MAX_PAGE_SIZE', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE + 1 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });

    it('should reject page below 1', async () => {
      const dto = createDto({ page: 0 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should reject limit below 1', async () => {
      const dto = createDto({ limit: 0 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });
  });

  describe('invalid input', () => {
    it('should reject a non-string courseId', async () => {
      const dto = createDto({ courseId: 123 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('courseId');
    });

    it('should reject an object courseId', async () => {
      const dto = createDto({ courseId: { id: 'abc' } });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('courseId');
    });

    it('should reject a non-numeric page', async () => {
      const dto = createDto({ page: 'abc' });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('page');
    });

    it('should reject a non-integer limit', async () => {
      const dto = createDto({ limit: 10.5 });

      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(getErrorProperties(errors)).toContain('limit');
    });
  });
});
