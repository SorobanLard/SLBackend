import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FraudFlagStatus, FraudRiskLevel } from '@prisma/client';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { FraudQueueQueryDto } from './fraud-queue-query.dto';

describe('FraudQueueQueryDto', () => {
  const parse = (plain: Record<string, unknown>) =>
    plainToInstance(FraudQueueQueryDto, plain, { enableImplicitConversion: true });

  const errorProps = async (dto: object): Promise<string[]> =>
    (await validate(dto)).map((e) => e.property);

  it('accepts an empty query because every field is optional', async () => {
    const dto = parse({});

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBeUndefined();
    expect(dto.riskLevel).toBeUndefined();
    expect(dto.page).toBeUndefined();
    expect(dto.limit).toBeUndefined();
  });

  it('accepts a fully populated valid payload', async () => {
    const dto = parse({
      status: FraudFlagStatus.OPEN,
      riskLevel: FraudRiskLevel.HIGH,
      page: '2',
      limit: '50',
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBe(FraudFlagStatus.OPEN);
    expect(dto.riskLevel).toBe(FraudRiskLevel.HIGH);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(50);
  });

  it.each(Object.values(FraudFlagStatus))('accepts status %s', async (status) => {
    const dto = parse({ status });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBe(status);
  });

  it.each(Object.values(FraudRiskLevel))('accepts riskLevel %s', async (riskLevel) => {
    const dto = parse({ riskLevel });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.riskLevel).toBe(riskLevel);
  });

  it('accepts status and riskLevel independently', async () => {
    const dto = parse({ status: FraudFlagStatus.CONFIRMED });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBe(FraudFlagStatus.CONFIRMED);
    expect(dto.riskLevel).toBeUndefined();
  });

  it('rejects an unknown status', async () => {
    const dto = parse({ status: 'PENDING' });

    expect(await errorProps(dto)).toContain('status');
  });

  it('rejects an unknown riskLevel', async () => {
    const dto = parse({ riskLevel: 'EXTREME' });

    expect(await errorProps(dto)).toContain('riskLevel');
  });

  it('rejects lowercase enum values', async () => {
    const dto = parse({ status: 'open', riskLevel: 'high' });

    const props = await errorProps(dto);

    expect(props).toContain('status');
    expect(props).toContain('riskLevel');
  });

  it('rejects non-string enum values', async () => {
    const dto = parse({ status: 1, riskLevel: { level: 'HIGH' } });

    const props = await errorProps(dto);

    expect(props).toContain('status');
    expect(props).toContain('riskLevel');
  });

  it('accepts the documented page and limit boundaries', async () => {
    const dto = parse({ page: '1', limit: String(MAX_PAGE_SIZE) });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(MAX_PAGE_SIZE);
  });

  it('rejects page below one', async () => {
    const dto = parse({ page: '0' });

    expect(await errorProps(dto)).toContain('page');
  });

  it('rejects limit below one', async () => {
    const dto = parse({ limit: '0' });

    expect(await errorProps(dto)).toContain('limit');
  });

  it('rejects limit above the maximum page size', async () => {
    const dto = parse({ limit: String(MAX_PAGE_SIZE + 1) });

    expect(await errorProps(dto)).toContain('limit');
  });

  it('rejects non-integer page and limit values', async () => {
    const dto = parse({ page: '1.5', limit: 'abc' });

    const props = await errorProps(dto);

    expect(props).toContain('page');
    expect(props).toContain('limit');
  });

  it('keeps query-string transformations stable', async () => {
    const dto = parse({ page: '3', limit: '25', status: 'HELD', riskLevel: 'CRITICAL' });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.page).toBe(3);
    expect(dto.limit).toBe(25);
    expect(dto.status).toBe(FraudFlagStatus.HELD);
    expect(dto.riskLevel).toBe(FraudRiskLevel.CRITICAL);
  });
});
