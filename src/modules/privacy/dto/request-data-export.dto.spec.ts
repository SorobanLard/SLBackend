import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RequestDataExportDto } from './request-data-export.dto';

describe('RequestDataExportDto (Issue #576)', () => {
  const createDto = (plain: Record<string, unknown>): RequestDataExportDto =>
    plainToInstance(RequestDataExportDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('valid payloads', () => {
    it('accepts an empty payload (scope is optional)', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBeUndefined();
    });

    it('accepts the documented scope value "self"', async () => {
      const dto = createDto({ scope: 'self' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBe('self');
    });

    it('accepts an explicit undefined scope', async () => {
      const dto = createDto({ scope: undefined });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.scope).toBeUndefined();
    });
  });

  describe('invalid payloads', () => {
    it('rejects any scope other than "self"', async () => {
      expect(await getErrorProperties({ scope: 'other' })).toEqual(['scope']);
      expect(await getErrorProperties({ scope: 'SELF' })).toEqual(['scope']);
      expect(await getErrorProperties({ scope: 'self ' })).toEqual(['scope']);
    });

    it('rejects non-string scope values', async () => {
      expect(await getErrorProperties({ scope: 1 })).toEqual(['scope']);
      expect(await getErrorProperties({ scope: true })).toEqual(['scope']);
      expect(await getErrorProperties({ scope: null })).toEqual(['scope']);
      expect(await getErrorProperties({ scope: ['self'] })).toEqual(['scope']);
      expect(await getErrorProperties({ scope: { value: 'self' } })).toEqual([
        'scope',
      ]);
    });

    it('reports the documented message for an invalid scope', async () => {
      const dto = createDto({ scope: 'other' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('scope');
      expect(errors[0].constraints).toEqual({
        isIn: 'Data exports can only be requested for yourself',
      });
    });
  });

  describe('transformations', () => {
    it('keeps the scope value stable through plainToInstance', async () => {
      const dto = createDto({ scope: 'self' });

      expect(dto).toBeInstanceOf(RequestDataExportDto);
      expect(dto.scope).toBe('self');
      expect(await validate(dto)).toHaveLength(0);
    });

    it('does not coerce a non-string scope into "self"', async () => {
      const dto = createDto({ scope: 1 });

      expect(dto.scope).toBe(1);
      expect(await validate(dto)).toHaveLength(1);
    });
  });
});
