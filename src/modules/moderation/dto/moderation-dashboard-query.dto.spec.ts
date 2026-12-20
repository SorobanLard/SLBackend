import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReportCategory, ReportStatus, ReportTargetType } from '@prisma/client';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { ModerationDashboardQueryDto } from './moderation-dashboard-query.dto';

describe('ModerationDashboardQueryDto', () => {
  const createDto = (
    plain: Record<string, unknown>,
  ): ModerationDashboardQueryDto =>
    plainToInstance(ModerationDashboardQueryDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty query — all filters are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBeUndefined();
      expect(dto.targetType).toBeUndefined();
      expect(dto.category).toBeUndefined();
    });

    it('accepts a fully populated valid payload', async () => {
      const dto = createDto({
        status: ReportStatus.PENDING,
        targetType: ReportTargetType.COURSE,
        category: ReportCategory.SPAM,
        page: 2,
        limit: 50,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(ReportStatus.PENDING);
      expect(dto.targetType).toBe(ReportTargetType.COURSE);
      expect(dto.category).toBe(ReportCategory.SPAM);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('accepts every documented ReportStatus value', async () => {
      for (const status of Object.values(ReportStatus)) {
        const dto = createDto({ status });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      }
    });

    it('accepts every documented ReportTargetType value', async () => {
      for (const targetType of Object.values(ReportTargetType)) {
        const dto = createDto({ targetType });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.targetType).toBe(targetType);
      }
    });

    it('accepts every documented ReportCategory value', async () => {
      for (const category of Object.values(ReportCategory)) {
        const dto = createDto({ category });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.category).toBe(category);
      }
    });

    it('accepts each filter independently', async () => {
      const statusOnly = createDto({ status: ReportStatus.UNDER_REVIEW });
      const targetOnly = createDto({ targetType: ReportTargetType.COMMENT });
      const categoryOnly = createDto({ category: ReportCategory.HARASSMENT });

      expect(await validate(statusOnly)).toHaveLength(0);
      expect(await validate(targetOnly)).toHaveLength(0);
      expect(await validate(categoryOnly)).toHaveLength(0);
    });
  });

  describe('boundary values', () => {
    it('accepts the minimum page and limit of 1', async () => {
      const dto = createDto({ page: 1, limit: 1 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(1);
    });

    it('accepts the maximum limit of MAX_PAGE_SIZE', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });

    it('rejects a limit above MAX_PAGE_SIZE', async () => {
      const errors = await getErrorProperties({ limit: MAX_PAGE_SIZE + 1 });

      expect(errors).toContain('limit');
    });

    it('rejects page below 1', async () => {
      const errors = await getErrorProperties({ page: 0 });

      expect(errors).toContain('page');
    });

    it('rejects limit below 1', async () => {
      const errors = await getErrorProperties({ limit: 0 });

      expect(errors).toContain('limit');
    });
  });

  describe('transformations', () => {
    it('coerces query-string page and limit into numbers', async () => {
      const dto = createDto({ page: '3', limit: '25' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(25);
    });

    it('keeps enum filters as their original string values', async () => {
      const dto = createDto({
        status: 'RESOLVED',
        targetType: 'PROFILE',
        category: 'COPYRIGHT',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(ReportStatus.RESOLVED);
      expect(dto.targetType).toBe(ReportTargetType.PROFILE);
      expect(dto.category).toBe(ReportCategory.COPYRIGHT);
    });
  });

  describe('invalid input', () => {
    it('rejects an unknown status', async () => {
      const errors = await getErrorProperties({ status: 'ARCHIVED' });

      expect(errors).toContain('status');
    });

    it('rejects an unknown targetType', async () => {
      const errors = await getErrorProperties({ targetType: 'LESSON' });

      expect(errors).toContain('targetType');
    });

    it('rejects an unknown category', async () => {
      const errors = await getErrorProperties({ category: 'NOT_A_CATEGORY' });

      expect(errors).toContain('category');
    });

    it('rejects lowercase enum values', async () => {
      const errors = await getErrorProperties({
        status: 'pending',
        targetType: 'course',
        category: 'spam',
      });

      expect(errors).toEqual(['category', 'status', 'targetType']);
    });

    it('rejects non-string enum values', async () => {
      const errors = await getErrorProperties({
        status: 123,
        targetType: true,
        category: {},
      });

      expect(errors).toEqual(['category', 'status', 'targetType']);
    });

    it('rejects non-numeric page and limit', async () => {
      const errors = await getErrorProperties({ page: 'abc', limit: 'xyz' });

      expect(errors).toEqual(['limit', 'page']);
    });

    it('rejects non-integer page and limit', async () => {
      const errors = await getErrorProperties({ page: 1.5, limit: 2.5 });

      expect(errors).toEqual(['limit', 'page']);
    });
  });
});
