import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CronJobStatus } from '@prisma/client';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { QueryCronRunsDto } from './query-cron-runs.dto';

describe('QueryCronRunsDto', () => {
  const createDto = (plain: Record<string, unknown>): QueryCronRunsDto =>
    plainToInstance(QueryCronRunsDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  describe('success path', () => {
    it('should validate with all optional filters provided', async () => {
      const plain = {
        jobName: 'cleanup-expired-sessions',
        status: CronJobStatus.SUCCESS,
        from: '2024-01-01T00:00:00.000Z',
        to: '2024-12-31T23:59:59.999Z',
        page: 1,
        limit: 20,
      };

      const dto = createDto(plain);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.jobName).toBe('cleanup-expired-sessions');
      expect(dto.status).toBe(CronJobStatus.SUCCESS);
      expect(dto.from).toBe('2024-01-01T00:00:00.000Z');
      expect(dto.to).toBe('2024-12-31T23:59:59.999Z');
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(20);
    });

    it('should validate with no filters provided', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.jobName).toBeUndefined();
      expect(dto.status).toBeUndefined();
      expect(dto.from).toBeUndefined();
      expect(dto.to).toBeUndefined();
    });

    it('should validate with only some optional filters provided', async () => {
      const dto = createDto({ jobName: 'sync-events' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.jobName).toBe('sync-events');
      expect(dto.status).toBeUndefined();
      expect(dto.from).toBeUndefined();
      expect(dto.to).toBeUndefined();
    });

    it.each(Object.values(CronJobStatus))(
      'should accept the %s status value',
      async (status) => {
        const dto = createDto({ status });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      },
    );

    it('should transform query-string pagination values into numbers', async () => {
      const dto = createDto({ page: '2', limit: '50' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('should accept the documented pagination boundary values', async () => {
      const dto = createDto({ page: 1, limit: MAX_PAGE_SIZE });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });
  });

  describe('invalid input', () => {
    it('should reject a non-string jobName', async () => {
      const errorProperties = await getErrorProperties({ jobName: 12345 });

      expect(errorProperties).toEqual(['jobName']);
    });

    it('should reject an invalid status enum value', async () => {
      const errorProperties = await getErrorProperties({
        status: 'NOT_A_VALID_STATUS',
      });

      expect(errorProperties).toEqual(['status']);
    });

    it('should reject an invalid date string for from', async () => {
      const errorProperties = await getErrorProperties({ from: 'not-a-date' });

      expect(errorProperties).toEqual(['from']);
    });

    it('should reject an invalid date string for to', async () => {
      const errorProperties = await getErrorProperties({ to: 'not-a-date' });

      expect(errorProperties).toEqual(['to']);
    });

    it('should reject pagination values below the documented minimum', async () => {
      const errorProperties = await getErrorProperties({ page: 0, limit: 0 });

      expect(errorProperties).toEqual(['limit', 'page']);
    });

    it('should reject a limit above the documented maximum', async () => {
      const errorProperties = await getErrorProperties({
        limit: MAX_PAGE_SIZE + 1,
      });

      expect(errorProperties).toEqual(['limit']);
    });

    it('should reject non-numeric pagination values', async () => {
      const errorProperties = await getErrorProperties({
        page: 'abc',
        limit: 'xyz',
      });

      expect(errorProperties).toEqual(['limit', 'page']);
    });

    it('should report all invalid properties deterministically', async () => {
      const errorProperties = await getErrorProperties({
        jobName: 123,
        status: 'INVALID',
        from: 'nope',
        to: 'nope',
        page: 0,
        limit: MAX_PAGE_SIZE + 1,
      });

      expect(errorProperties).toEqual([
        'from',
        'jobName',
        'limit',
        'page',
        'status',
        'to',
      ]);
    });
  });
});
