import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RefundStatus } from '@prisma/client';
import { RefundQueryDto } from './refund-query.dto';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';

describe('RefundQueryDto', () => {
  const parse = (plain: Record<string, unknown>) =>
    plainToInstance(RefundQueryDto, plain, { enableImplicitConversion: true });

  const errorProps = async (dto: object): Promise<string[]> =>
    (await validate(dto)).map((e) => e.property);

  it('accepts an empty query and leaves all filters undefined', async () => {
    const dto = parse({});

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBeUndefined();
    expect(dto.page).toBeUndefined();
    expect(dto.limit).toBeUndefined();
  });

  it.each(Object.values(RefundStatus))(
    'accepts the valid refund status %s',
    async (status) => {
      const dto = parse({ status });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.status).toBe(status);
    },
  );

  it('accepts a full query with status and pagination', async () => {
    const dto = parse({ status: RefundStatus.PENDING, page: '2', limit: '50' });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.status).toBe(RefundStatus.PENDING);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(50);
  });

  it('rejects an unknown refund status', async () => {
    const dto = parse({ status: 'CANCELLED' });

    expect(await errorProps(dto)).toContain('status');
  });

  it('rejects a lowercase refund status', async () => {
    const dto = parse({ status: 'pending' });

    expect(await errorProps(dto)).toContain('status');
  });

  it('rejects a non-string refund status', async () => {
    const dto = parse({ status: 123 });

    expect(await errorProps(dto)).toContain('status');
  });

  it('accepts the minimum page and limit boundaries', async () => {
    const dto = parse({ page: '1', limit: '1' });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(1);
  });

  it('accepts a limit equal to the maximum page size', async () => {
    const dto = parse({ limit: String(MAX_PAGE_SIZE) });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.limit).toBe(MAX_PAGE_SIZE);
  });

  it('rejects a limit above the maximum page size', async () => {
    const dto = parse({ limit: String(MAX_PAGE_SIZE + 1) });

    expect(await errorProps(dto)).toContain('limit');
  });

  it('rejects a page below one', async () => {
    const dto = parse({ page: '0' });

    expect(await errorProps(dto)).toContain('page');
  });

  it('rejects non-integer pagination values', async () => {
    const dto = parse({ page: '1.5', limit: 'abc' });

    expect(await errorProps(dto)).toEqual(
      expect.arrayContaining(['page', 'limit']),
    );
  });
});
