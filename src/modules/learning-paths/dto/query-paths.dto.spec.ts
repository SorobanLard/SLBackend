import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { QueryPathsDto } from './query-paths.dto';

describe('QueryPathsDto (Issue #558)', () => {
  const createDto = (plain: Record<string, unknown>): QueryPathsDto =>
    plainToInstance(QueryPathsDto, plain, { enableImplicitConversion: true });

  const errorProps = async (plain: Record<string, unknown>): Promise<string[]> =>
    (await validate(createDto(plain))).map((e) => e.property).sort();

  describe('success path', () => {
    it('accepts an empty query — all fields are optional', async () => {
      const dto = createDto({});

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.search).toBeUndefined();
      expect(dto.status).toBeUndefined();
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        search: 'stellar basics',
        status: 'PUBLISHED',
        page: '2',
        limit: '50',
      });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.search).toBe('stellar basics');
      expect(dto.status).toBe('PUBLISHED');
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it.each(['DRAFT', 'PUBLISHED', 'ARCHIVED'])(
      'accepts the documented status %s',
      async (status) => {
        const dto = createDto({ status });

        expect(await validate(dto)).toHaveLength(0);
        expect(dto.status).toBe(status);
      },
    );

    it('accepts search alone', async () => {
      const dto = createDto({ search: 'soroban' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.search).toBe('soroban');
    });

    it('accepts an empty search string', async () => {
      const dto = createDto({ search: '' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.search).toBe('');
    });
  });

  describe('boundary values', () => {
    it('accepts page 1 and limit 1', async () => {
      const dto = createDto({ page: '1', limit: '1' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(1);
    });

    it('accepts a limit equal to the maximum page size', async () => {
      const dto = createDto({ limit: String(MAX_PAGE_SIZE) });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });

    it('rejects a limit above the maximum page size', async () => {
      expect(await errorProps({ limit: String(MAX_PAGE_SIZE + 1) })).toContain(
        'limit',
      );
    });

    it('rejects a page below one', async () => {
      expect(await errorProps({ page: '0' })).toContain('page');
    });

    it('rejects a limit below one', async () => {
      expect(await errorProps({ limit: '0' })).toContain('limit');
    });
  });

  describe('malformed values', () => {
    it('rejects a non-string search', async () => {
      expect(await errorProps({ search: 123 })).toContain('search');
    });

    it('rejects an array search', async () => {
      expect(await errorProps({ search: ['a', 'b'] })).toContain('search');
    });

    it('rejects an undocumented status', async () => {
      expect(await errorProps({ status: 'DELETED' })).toContain('status');
    });

    it('rejects a lowercase status', async () => {
      expect(await errorProps({ status: 'published' })).toContain('status');
    });

    it('rejects a non-numeric page', async () => {
      expect(await errorProps({ page: 'abc' })).toContain('page');
    });

    it('rejects a non-integer limit', async () => {
      expect(await errorProps({ limit: '10.5' })).toContain('limit');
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

    it('leaves search and status untouched', async () => {
      const dto = createDto({ search: '  Stellar  ', status: 'DRAFT' });

      expect(dto.search).toBe('  Stellar  ');
      expect(dto.status).toBe('DRAFT');
    });
  });
});
