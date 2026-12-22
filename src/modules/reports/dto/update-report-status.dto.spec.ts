import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReportStatus } from '@prisma/client';
import { UpdateReportStatusDto } from './update-report-status.dto';

describe('UpdateReportStatusDto (Issue #589)', () => {
  const createDto = (
    plain: Record<string, unknown>,
  ): UpdateReportStatusDto =>
    plainToInstance(UpdateReportStatusDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  it('accepts a status with no resolution note', async () => {
    const dto = createDto({ status: ReportStatus.UNDER_REVIEW });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBe(ReportStatus.UNDER_REVIEW);
    expect(dto.resolutionNote).toBeUndefined();
  });

  it('accepts a fully populated payload', async () => {
    const dto = createDto({
      status: ReportStatus.RESOLVED,
      resolutionNote: 'Course description updated.',
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBe(ReportStatus.RESOLVED);
    expect(dto.resolutionNote).toBe('Course description updated.');
  });

  it.each(Object.values(ReportStatus))(
    'accepts status value %s',
    async (status) => {
      expect(await validate(createDto({ status }))).toHaveLength(0);
    },
  );

  it('accepts a resolution note at the 1000-character boundary', async () => {
    const resolutionNote = 'a'.repeat(1000);
    const dto = createDto({ status: ReportStatus.DISMISSED, resolutionNote });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.resolutionNote).toHaveLength(1000);
  });

  it('accepts an empty resolution note', async () => {
    const dto = createDto({
      status: ReportStatus.RESOLVED,
      resolutionNote: '',
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects a missing status', async () => {
    expect(await getErrorProperties({ resolutionNote: 'Reviewed' })).toEqual([
      'status',
    ]);
  });

  it('rejects an unknown status', async () => {
    expect(await getErrorProperties({ status: 'ARCHIVED' })).toEqual([
      'status',
    ]);
  });

  it('rejects a non-string resolution note', async () => {
    expect(
      await getErrorProperties({
        status: ReportStatus.RESOLVED,
        resolutionNote: 123,
      }),
    ).toEqual(['resolutionNote']);
  });

  it('rejects a resolution note over 1000 characters', async () => {
    expect(
      await getErrorProperties({
        status: ReportStatus.RESOLVED,
        resolutionNote: 'a'.repeat(1001),
      }),
    ).toEqual(['resolutionNote']);
  });
});
