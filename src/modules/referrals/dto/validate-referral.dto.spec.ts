import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ValidateReferralDto } from './validate-referral.dto';

describe('ValidateReferralDto (Issue #582)', () => {
  const createDto = (plain: Record<string, unknown>): ValidateReferralDto =>
    plainToInstance(ValidateReferralDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  const validBase: Record<string, unknown> = {
    code: 'SOROBANLARD-A1B2C3',
  };

  describe('success path', () => {
    it('accepts a representative valid payload', async () => {
      const dto = createDto(validBase);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('SOROBANLARD-A1B2C3');
    });

    it('accepts various valid referral code formats', async () => {
      const codes = [
        'SOROBANLARD-A1B2C3',
        'REF-123',
        'DISCOUNT2024',
        'code-with-dashes',
        'code_with_underscores',
        'MixedCase123',
      ];

      for (const code of codes) {
        const dto = createDto({ code });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.code).toBe(code);
      }
    });

    it('accepts referral code with spaces', async () => {
      const dto = createDto({ code: 'CODE WITH SPACES' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('CODE WITH SPACES');
    });

    it('accepts long referral codes', async () => {
      const longCode = 'A'.repeat(100);
      const dto = createDto({ code: longCode });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe(longCode);
    });

    it('accepts single character code', async () => {
      const dto = createDto({ code: 'X' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('X');
    });

    it('keeps provided values stable (no unintended transformation)', async () => {
      const dto = createDto({ code: '  SOROBANLARD-A1B2C3  ' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('  SOROBANLARD-A1B2C3  ');
    });

    it('accepts special characters in code', async () => {
      const dto = createDto({ code: 'REF@2024!#$%' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('REF@2024!#$%');
    });
  });

  describe('required fields', () => {
    it('rejects a payload missing code', async () => {
      expect(await getErrorProperties({})).toEqual(['code']);
    });

    it('rejects undefined code', async () => {
      expect(await getErrorProperties({ code: undefined })).toEqual(['code']);
    });

    it('rejects null code', async () => {
      expect(await getErrorProperties({ code: null })).toEqual(['code']);
    });

    it('rejects empty string code', async () => {
      expect(await getErrorProperties({ code: '' })).toEqual(['code']);
    });

    it('rejects whitespace-only code', async () => {
      expect(await getErrorProperties({ code: '   ' })).toEqual(['code']);
    });
  });

  describe('malformed values', () => {
    it('rejects non-string code (number)', async () => {
      expect(await getErrorProperties({ code: 12345 })).toEqual(['code']);
    });

    it('rejects non-string code (object)', async () => {
      expect(await getErrorProperties({ code: { value: 'REF-123' } })).toEqual(
        ['code'],
      );
    });

    it('rejects non-string code (array)', async () => {
      expect(await getErrorProperties({ code: ['REF-123'] })).toEqual([
        'code',
      ]);
    });

    it('rejects non-string code (boolean)', async () => {
      expect(await getErrorProperties({ code: true })).toEqual(['code']);
    });

    it('rejects empty string after trimming (whitespace only)', async () => {
      expect(await getErrorProperties({ code: '    ' })).toEqual(['code']);
    });

    it('rejects tab-only string', async () => {
      expect(await getErrorProperties({ code: '\t\t\t' })).toEqual(['code']);
    });

    it('rejects newline-only string', async () => {
      expect(await getErrorProperties({ code: '\n\n' })).toEqual(['code']);
    });
  });
});
