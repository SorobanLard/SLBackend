import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReportStatus, ReportTargetType } from '@prisma/client';
import { QueryMyReportsDto, QueryAdminReportsDto } from './query-reports.dto';

describe('QueryMyReportsDto (Issue #586)', () => {
  const createDto = (plain: Record<string, unknown>): QueryMyReportsDto =>
    plainToInstance(QueryMyReportsDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty object — all fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBeUndefined();
    });

    it('accepts each valid ReportStatus value', async () => {
      for (const status of Object.values(ReportStatus)) {
        const dto = createDto({ status });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      }
    });

    it('inherits pagination: accepts valid page and limit', async () => {
      const dto = createDto({ page: '2', limit: '50' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('accepts status together with pagination', async () => {
      const dto = createDto({
        status: ReportStatus.PENDING,
        page: '1',
        limit: '20',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(ReportStatus.PENDING);
    });
  });

  describe('invalid input', () => {
    it('rejects an unknown status value', async () => {
      expect(await getErrorProperties({ status: 'UNKNOWN_STATUS' })).toContain('status');
    });

    it('rejects a numeric status', async () => {
      expect(await getErrorProperties({ status: 1 })).toContain('status');
    });

    it('rejects page below minimum (0)', async () => {
      expect(await getErrorProperties({ page: '0' })).toContain('page');
    });

    it('rejects limit above maximum (101)', async () => {
      expect(await getErrorProperties({ limit: '101' })).toContain('limit');
    });
  });
});

describe('QueryAdminReportsDto (Issue #586)', () => {
  const createDto = (plain: Record<string, unknown>): QueryAdminReportsDto =>
    plainToInstance(QueryAdminReportsDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty object — all fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBeUndefined();
      expect(dto.targetType).toBeUndefined();
      expect(dto.category).toBeUndefined();
      expect(dto.severity).toBeUndefined();
    });

    it('accepts each valid ReportStatus value', async () => {
      for (const status of Object.values(ReportStatus)) {
        const dto = createDto({ status });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      }
    });

    it('accepts each valid ReportTargetType value', async () => {
      for (const targetType of Object.values(ReportTargetType)) {
        const dto = createDto({ targetType });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.targetType).toBe(targetType);
      }
    });

    it('accepts a category string', async () => {
      const dto = createDto({ category: 'spam' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.category).toBe('spam');
    });

    it('accepts a severity string', async () => {
      const dto = createDto({ severity: 'high' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.severity).toBe('high');
    });

    it('accepts all optional fields together', async () => {
      const dto = createDto({
        status: ReportStatus.UNDER_REVIEW,
        targetType: ReportTargetType.COURSE,
        category: 'hate_speech',
        severity: 'critical',
        page: '1',
        limit: '10',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.status).toBe(ReportStatus.UNDER_REVIEW);
      expect(dto.targetType).toBe(ReportTargetType.COURSE);
      expect(dto.category).toBe('hate_speech');
      expect(dto.severity).toBe('critical');
    });
  });

  describe('invalid input', () => {
    it('rejects an unknown status value', async () => {
      expect(await getErrorProperties({ status: 'UNKNOWN_STATUS' })).toContain('status');
    });

    it('rejects an unknown targetType value', async () => {
      expect(await getErrorProperties({ targetType: 'UNKNOWN_TYPE' })).toContain('targetType');
    });

    it('rejects a numeric category', async () => {
      expect(await getErrorProperties({ category: 42 })).toContain('category');
    });

    it('rejects a numeric severity', async () => {
      expect(await getErrorProperties({ severity: 99 })).toContain('severity');
    });

    it('rejects page below minimum (0)', async () => {
      expect(await getErrorProperties({ page: '0' })).toContain('page');
    });

    it('rejects limit above maximum (101)', async () => {
      expect(await getErrorProperties({ limit: '101' })).toContain('limit');
    });
  });
});
