import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { LeaderboardQueryDto, LeaderboardScope } from './leaderboard-query.dto';

describe('LeaderboardQueryDto (Issue #553)', () => {
  const createDto = (plain: Record<string, unknown>): LeaderboardQueryDto =>
    plainToInstance(LeaderboardQueryDto, plain, {
      enableImplicitConversion: true,
    });

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts a global scope payload', async () => {
      const dto = createDto({ scope: LeaderboardScope.GLOBAL });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBe('global');
      expect(dto.courseId).toBeUndefined();
    });

    it('accepts a course scope payload with a courseId', async () => {
      const dto = createDto({
        scope: LeaderboardScope.COURSE,
        courseId: 'course-123',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBe('course');
      expect(dto.courseId).toBe('course-123');
    });

    it('accepts a full payload with pagination', async () => {
      const dto = createDto({
        scope: 'global',
        page: '2',
        limit: '50',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('accepts a limit equal to the maximum page size', async () => {
      const dto = createDto({
        scope: 'global',
        limit: String(MAX_PAGE_SIZE),
      });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });

    it('accepts a page equal to the minimum boundary', async () => {
      const dto = createDto({ scope: 'global', page: '1', limit: '1' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(1);
    });
  });

  describe('required fields', () => {
    it('rejects a payload without scope', async () => {
      expect(await getErrorProperties({})).toContain('scope');
    });

    it('rejects an unknown scope value', async () => {
      expect(await getErrorProperties({ scope: 'team' })).toContain('scope');
    });

    it('rejects a non-string scope value', async () => {
      expect(await getErrorProperties({ scope: 42 })).toContain('scope');
    });
  });

  describe('optional fields', () => {
    it('rejects a non-string courseId', async () => {
      expect(
        await getErrorProperties({ scope: 'course', courseId: 123 }),
      ).toContain('courseId');
    });

    it('accepts a course scope without courseId (optional at DTO level)', async () => {
      const dto = createDto({ scope: 'course' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.courseId).toBeUndefined();
    });
  });

  describe('pagination boundaries', () => {
    it('rejects a limit above the maximum page size', async () => {
      expect(
        await getErrorProperties({
          scope: 'global',
          limit: String(MAX_PAGE_SIZE + 1),
        }),
      ).toContain('limit');
    });

    it('rejects a limit below one', async () => {
      expect(
        await getErrorProperties({ scope: 'global', limit: '0' }),
      ).toContain('limit');
    });

    it('rejects a page below one', async () => {
      expect(
        await getErrorProperties({ scope: 'global', page: '0' }),
      ).toContain('page');
    });

    it('rejects a non-integer limit', async () => {
      expect(
        await getErrorProperties({ scope: 'global', limit: '10.5' }),
      ).toContain('limit');
    });

    it('rejects a non-numeric page', async () => {
      expect(
        await getErrorProperties({ scope: 'global', page: 'abc' }),
      ).toContain('page');
    });
  });

  describe('transformations', () => {
    it('coerces query-string pagination values into numbers', async () => {
      const dto = createDto({ scope: 'global', page: '3', limit: '25' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(25);
    });

    it('leaves pagination undefined when omitted', async () => {
      const dto = createDto({ scope: 'global' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });
  });
});
