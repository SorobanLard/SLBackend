import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SearchQueryDto } from './search-query.dto';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';

const validateDto = async (payload: Record<string, unknown>) => {
  const dto = plainToInstance(SearchQueryDto, payload, {
    enableImplicitConversion: true,
  });
  const errors = await validate(dto);
  return { dto, errors };
};

const errorProps = async (payload: Record<string, unknown>): Promise<string[]> => {
  const { errors } = await validateDto(payload);
  return errors.map((e) => e.property);
};

const constraintKeys = (errors: Awaited<ReturnType<typeof validate>>) =>
  errors.flatMap((e) => Object.keys(e.constraints ?? {}));

describe('SearchQueryDto', () => {
  const validPayload = { query: 'typescript fundamentals' };

  describe('valid payloads', () => {
    it('accepts a payload with query only', async () => {
      const { errors } = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('accepts all optional fields alongside query', async () => {
      const { errors } = await validateDto({
        query: 'javascript',
        category: 'Programming',
        level: 'Beginner',
        language: 'English',
      });

      expect(errors).toHaveLength(0);
    });

    it('preserves field values on the transformed instance', async () => {
      const { dto, errors } = await validateDto({
        query: 'react hooks',
        category: 'Web Development',
        level: 'Intermediate',
        language: 'English',
      });

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(SearchQueryDto);
      expect(dto.query).toBe('react hooks');
      expect(dto.category).toBe('Web Development');
      expect(dto.level).toBe('Intermediate');
      expect(dto.language).toBe('English');
    });

    it('accepts pagination fields inherited from PaginationQueryDto', async () => {
      const { errors } = await validateDto({ query: 'python', page: '2', limit: '25' });

      expect(errors).toHaveLength(0);
    });

    it('coerces string page and limit to numbers', async () => {
      const { dto, errors } = await validateDto({ query: 'node.js', page: '3', limit: '50' });

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(50);
    });

    it('accepts limit equal to the maximum page size', async () => {
      const { errors } = await validateDto({
        query: 'golang',
        limit: String(MAX_PAGE_SIZE),
      });

      expect(errors).toHaveLength(0);
    });

    it('leaves page and limit undefined when omitted', async () => {
      const { dto, errors } = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('leaves optional filters undefined when omitted', async () => {
      const { dto } = await validateDto(validPayload);

      expect(dto.category).toBeUndefined();
      expect(dto.level).toBeUndefined();
      expect(dto.language).toBeUndefined();
    });
  });

  describe('invalid payloads — query field', () => {
    it('fails when query is missing', async () => {
      const props = await errorProps({});

      expect(props).toContain('query');
    });

    it('fails when query is not a string', async () => {
      const { errors } = await validateDto({ query: 123 });

      expect(errors.some((e) => e.property === 'query')).toBe(true);
      expect(constraintKeys(errors)).toContain('isString');
    });

    it('fails when query is null', async () => {
      const props = await errorProps({ query: null });

      expect(props).toContain('query');
    });

    it('fails when query is a boolean', async () => {
      const { errors } = await validateDto({ query: false });

      expect(errors.some((e) => e.property === 'query')).toBe(true);
      expect(constraintKeys(errors)).toContain('isString');
    });

    it('fails when query is an array', async () => {
      const { errors } = await validateDto({ query: ['typescript'] });

      expect(errors.some((e) => e.property === 'query')).toBe(true);
      expect(constraintKeys(errors)).toContain('isString');
    });
  });

  describe('invalid payloads — optional string filters', () => {
    it('fails when category is not a string', async () => {
      const { errors } = await validateDto({ ...validPayload, category: 99 });

      expect(errors.some((e) => e.property === 'category')).toBe(true);
      expect(constraintKeys(errors)).toContain('isString');
    });

    it('fails when level is not a string', async () => {
      const { errors } = await validateDto({ ...validPayload, level: true });

      expect(errors.some((e) => e.property === 'level')).toBe(true);
      expect(constraintKeys(errors)).toContain('isString');
    });

    it('fails when language is not a string', async () => {
      const { errors } = await validateDto({ ...validPayload, language: 42 });

      expect(errors.some((e) => e.property === 'language')).toBe(true);
      expect(constraintKeys(errors)).toContain('isString');
    });
  });

  describe('invalid payloads — inherited pagination fields', () => {
    it('fails when limit exceeds the maximum page size', async () => {
      const props = await errorProps({ query: 'rust', limit: String(MAX_PAGE_SIZE + 1) });

      expect(props).toContain('limit');
    });

    it('fails when limit is below one', async () => {
      const props = await errorProps({ query: 'rust', limit: '0' });

      expect(props).toContain('limit');
    });

    it('fails when page is below one', async () => {
      const props = await errorProps({ query: 'rust', page: '0' });

      expect(props).toContain('page');
    });

    it('fails when page is negative', async () => {
      const props = await errorProps({ query: 'rust', page: '-1' });

      expect(props).toContain('page');
    });

    it('fails when limit is non-numeric', async () => {
      const props = await errorProps({ query: 'rust', limit: 'many' });

      expect(props).toContain('limit');
    });

    it('fails when limit is a decimal', async () => {
      const props = await errorProps({ query: 'rust', limit: '10.5' });

      expect(props).toContain('limit');
    });
  });

  describe('edge cases', () => {
    it('accepts an empty string as query (no @IsNotEmpty constraint)', async () => {
      const { errors } = await validateDto({ query: '' });

      const queryErrors = errors.filter((e) => e.property === 'query');
      expect(queryErrors).toHaveLength(0);
    });

    it('ignores unknown extra fields', async () => {
      const { errors } = await validateDto({ query: 'docker', unknownField: 'value' });

      expect(errors).toHaveLength(0);
    });

    it('accepts level values matching documented strings (Beginner, Intermediate, Advanced)', async () => {
      for (const level of ['Beginner', 'Intermediate', 'Advanced']) {
        const { errors } = await validateDto({ query: 'course', level });
        expect(errors).toHaveLength(0);
      }
    });
  });
});
