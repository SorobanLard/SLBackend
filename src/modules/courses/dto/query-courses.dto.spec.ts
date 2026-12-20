import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CourseStatus } from '@prisma/client';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { QueryCoursesDto } from './query-courses.dto';

describe('QueryCoursesDto (Issue #532)', () => {
  const createDto = (plain: Record<string, unknown>): QueryCoursesDto =>
    plainToInstance(QueryCoursesDto, plain, { enableImplicitConversion: true });

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty query — every filter is optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.category).toBeUndefined();
      expect(dto.level).toBeUndefined();
      expect(dto.search).toBeUndefined();
      expect(dto.status).toBeUndefined();
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('accepts a fully populated valid payload', async () => {
      const dto = createDto({
        category: 'blockchain',
        level: 'beginner',
        search: 'soroban smart contracts',
        status: CourseStatus.ACTIVE,
        page: '2',
        limit: '50',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.category).toBe('blockchain');
      expect(dto.level).toBe('beginner');
      expect(dto.search).toBe('soroban smart contracts');
      expect(dto.status).toBe(CourseStatus.ACTIVE);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it.each(Object.values(CourseStatus))(
      'accepts the documented status value %s',
      async (status) => {
        const dto = createDto({ status });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      },
    );

    it('accepts each filter independently', async () => {
      expect(await getErrorProperties({ category: 'blockchain' })).toEqual([]);
      expect(await getErrorProperties({ level: 'advanced' })).toEqual([]);
      expect(await getErrorProperties({ search: 'rust' })).toEqual([]);
      expect(await getErrorProperties({ status: CourseStatus.DRAFT })).toEqual(
        [],
      );
    });

    it('accepts an empty string for the optional string filters', async () => {
      const dto = createDto({ category: '', level: '', search: '' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.category).toBe('');
      expect(dto.level).toBe('');
      expect(dto.search).toBe('');
    });
  });

  describe('boundary values', () => {
    it('accepts page 1 and a limit equal to the maximum page size', async () => {
      const dto = createDto({ page: '1', limit: String(MAX_PAGE_SIZE) });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });

    it('rejects a limit above the maximum page size', async () => {
      expect(
        await getErrorProperties({ limit: String(MAX_PAGE_SIZE + 1) }),
      ).toContain('limit');
    });

    it('rejects a limit below one', async () => {
      expect(await getErrorProperties({ limit: '0' })).toContain('limit');
    });

    it('rejects a page below one', async () => {
      expect(await getErrorProperties({ page: '0' })).toContain('page');
    });

    it('rejects non-integer pagination values', async () => {
      expect(await getErrorProperties({ page: '1.5' })).toContain('page');
      expect(await getErrorProperties({ limit: 'abc' })).toContain('limit');
    });
  });

  describe('malformed values', () => {
    it('rejects a non-string category', async () => {
      expect(await getErrorProperties({ category: 123 })).toContain('category');
    });

    it('rejects a non-string level', async () => {
      expect(await getErrorProperties({ level: { nested: true } })).toContain(
        'level',
      );
    });

    it('rejects a non-string search term', async () => {
      expect(await getErrorProperties({ search: ['a', 'b'] })).toContain(
        'search',
      );
    });

    it('rejects an unknown status value', async () => {
      expect(await getErrorProperties({ status: 'NOT_A_STATUS' })).toContain(
        'status',
      );
    });

    it('rejects a lowercase status value', async () => {
      expect(await getErrorProperties({ status: 'active' })).toContain(
        'status',
      );
    });

    it('reports every invalid property at once', async () => {
      const props = await getErrorProperties({
        category: 1,
        level: 2,
        search: 3,
        status: 'NOPE',
        page: '0',
        limit: '0',
      });

      expect(props).toEqual([
        'category',
        'level',
        'limit',
        'page',
        'search',
        'status',
      ]);
    });
  });

  describe('transformations', () => {
    it('coerces query-string page and limit into numbers', async () => {
      const dto = createDto({ page: '3', limit: '25' });

      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(25);
      expect(typeof dto.page).toBe('number');
      expect(typeof dto.limit).toBe('number');
    });

    it('leaves string filters untouched', async () => {
      const dto = createDto({ category: ' blockchain ', search: 'Soroban' });

      expect(dto.category).toBe(' blockchain ');
      expect(dto.search).toBe('Soroban');
    });
  });
});
