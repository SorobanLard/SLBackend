import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DisableTwoFactorDto, EnableTwoFactorDto } from './two-factor.dto';

const getConstraintKeys = (errors: { constraints?: Record<string, string> }[]): string[] =>
  errors.flatMap((error) => Object.keys(error.constraints ?? {}));

describe('TwoFactorDto', () => {
  describe('EnableTwoFactorDto', () => {
    it('should validate successfully with a 6-character code', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: '123456' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('123456');
    });

    it('should validate successfully with a 6-character alphanumeric code', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: 'ab12CD' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('should fail when code is missing', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, {});

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'length']),
      );
    });

    it('should fail when code is a number', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: 123456 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(
        expect.arrayContaining(['isString', 'length']),
      );
    });

    it('should fail when code is an object', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: { value: '123456' } });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(
        expect.arrayContaining(['isString', 'length']),
      );
    });

    it('should fail when code is null', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: null });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'length']),
      );
    });

    it('should fail when code is an empty string', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: '' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(
        expect.arrayContaining(['isNotEmpty', 'length']),
      );
    });

    it('should fail when code is shorter than 6 characters (length 5)', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: '12345' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(['length']);
    });

    it('should fail when code is longer than 6 characters (length 7)', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: '1234567' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(['length']);
    });

    it('should fail when code is whitespace-only', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: '      ' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(['length']);
    });

    it('should fail when code has leading and trailing spaces making it longer than 6', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: ' 123456 ' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(['length']);
    });

    it('should accept a code with surrounding spaces only if total length is exactly 6', async () => {
      const dto = plainToInstance(EnableTwoFactorDto, { code: ' 1234 ' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('should enforce boundary lengths deterministically', async () => {
      const tooShort = plainToInstance(EnableTwoFactorDto, { code: '1'.repeat(5) });
      const exact = plainToInstance(EnableTwoFactorDto, { code: '1'.repeat(6) });
      const tooLong = plainToInstance(EnableTwoFactorDto, { code: '1'.repeat(7) });

      const [shortErrors, exactErrors, longErrors] = await Promise.all([
        validate(tooShort),
        validate(exact),
        validate(tooLong),
      ]);

      expect(getConstraintKeys(shortErrors)).toEqual(['length']);
      expect(exactErrors).toHaveLength(0);
      expect(getConstraintKeys(longErrors)).toEqual(['length']);
    });
  });

  describe('DisableTwoFactorDto', () => {
    it('should validate successfully with a 6-digit code', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: '123456' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('123456');
    });

    it('should validate successfully with a longer recovery code', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: 'ABCD-EFGH-IJKL-MNOP' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('ABCD-EFGH-IJKL-MNOP');
    });

    it('should accept arbitrary non-empty string lengths', async () => {
      const lengths = [1, 2, 5, 6, 7, 32, 128];

      for (const length of lengths) {
        const dto = plainToInstance(DisableTwoFactorDto, { code: 'a'.repeat(length) });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
      }
    });

    it('should fail when code is missing', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, {});

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString']),
      );
    });

    it('should fail when code is a number', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: 123456 });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(['isString']);
    });

    it('should fail when code is an object', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: { value: '123456' } });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(['isString']);
    });

    it('should fail when code is null', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: null });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString']),
      );
    });

    it('should fail when code is an empty string', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: '' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('code');
      expect(getConstraintKeys(errors)).toEqual(['isNotEmpty']);
    });

    it('should accept a whitespace-only code as a non-empty string', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: '   ' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('should accept a code with leading and trailing spaces', async () => {
      const dto = plainToInstance(DisableTwoFactorDto, { code: ' 123456 ' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe(' 123456 ');
    });
  });
});