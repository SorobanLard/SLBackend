import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateFeatureFlagDto } from './update-feature-flag.dto';

const validateDto = async (
  payload: unknown,
  options: { whitelist?: boolean; forbidNonWhitelisted?: boolean } = {
    whitelist: true,
    forbidNonWhitelisted: true,
  },
) => {
  const instance = plainToInstance(UpdateFeatureFlagDto, payload);
  return validate(instance as object, options);
};

const constraintProperties = (
  errors: { property: string; constraints?: Record<string, string> }[],
) =>
  errors.map((error) => ({
    property: error.property,
    constraints: Object.keys(error.constraints ?? {}),
  }));

describe('UpdateFeatureFlagDto', () => {
  describe('valid payloads', () => {
    it('should pass with an empty payload since all fields are optional', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(0);
    });

    it('should pass with a single optional field', async () => {
      const errors = await validateDto({ enabled: false });

      expect(errors).toHaveLength(0);
    });

    it('should pass with a fully populated payload', async () => {
      const errors = await validateDto({
        description: 'Enables the new payment flow',
        enabled: true,
        rolloutPercent: 50,
        allowedRoles: ['ADMIN', 'INSTRUCTOR'],
        allowedUserIds: ['user-1', 'user-2'],
        metadata: { variant: 'A', minVersion: '2.1.0' },
      });

      expect(errors).toHaveLength(0);
    });

    it('should accept an empty allowedRoles array as no role restriction', async () => {
      const errors = await validateDto({ allowedRoles: [] });

      expect(errors).toHaveLength(0);
    });

    it('should accept an empty description', async () => {
      const errors = await validateDto({ description: '' });

      expect(errors).toHaveLength(0);
    });
  });

  describe('optional fields', () => {
    it('should not require any field', async () => {
      const errors = await validateDto({ description: 'only description' });

      expect(errors).toHaveLength(0);
    });

    it('should reject a non-string description', async () => {
      const errors = await validateDto({ description: 123 });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'description',
          constraints: expect.arrayContaining(['isString']),
        },
      ]);
    });

    it('should reject a non-boolean enabled value', async () => {
      const errors = await validateDto({ enabled: 'yes' });

      expect(constraintProperties(errors)).toEqual([
        { property: 'enabled', constraints: expect.arrayContaining(['isBoolean']) },
      ]);
    });

    it('should reject a non-array allowedRoles value', async () => {
      const errors = await validateDto({ allowedRoles: 'ADMIN' });

      expect(constraintProperties(errors)).toEqual([
        { property: 'allowedRoles', constraints: expect.arrayContaining(['isArray']) },
      ]);
    });

    it('should reject non-string entries in allowedRoles', async () => {
      const errors = await validateDto({ allowedRoles: ['ADMIN', 42] });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'allowedRoles',
          constraints: expect.arrayContaining(['isString']),
        },
      ]);
    });

    it('should reject non-string entries in allowedUserIds', async () => {
      const errors = await validateDto({ allowedUserIds: [123] });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'allowedUserIds',
          constraints: expect.arrayContaining(['isString']),
        },
      ]);
    });
  });

  describe('boundary values', () => {
    it('should accept a description of length 500', async () => {
      const errors = await validateDto({ description: 'd'.repeat(500) });

      expect(errors).toHaveLength(0);
    });

    it('should reject a description longer than 500 characters', async () => {
      const errors = await validateDto({ description: 'd'.repeat(501) });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'description',
          constraints: expect.arrayContaining(['length']),
        },
      ]);
    });

    it('should accept rolloutPercent of 0', async () => {
      const errors = await validateDto({ rolloutPercent: 0 });

      expect(errors).toHaveLength(0);
    });

    it('should accept rolloutPercent of 100', async () => {
      const errors = await validateDto({ rolloutPercent: 100 });

      expect(errors).toHaveLength(0);
    });

    it('should reject rolloutPercent below 0', async () => {
      const errors = await validateDto({ rolloutPercent: -1 });

      expect(constraintProperties(errors)).toEqual([
        { property: 'rolloutPercent', constraints: expect.arrayContaining(['min']) },
      ]);
    });

    it('should reject rolloutPercent above 100', async () => {
      const errors = await validateDto({ rolloutPercent: 101 });

      expect(constraintProperties(errors)).toEqual([
        { property: 'rolloutPercent', constraints: expect.arrayContaining(['max']) },
      ]);
    });
  });

  describe('malformed values', () => {
    it('should reject a non-integer rolloutPercent', async () => {
      const errors = await validateDto({ rolloutPercent: 12.5 });

      expect(constraintProperties(errors)).toEqual([
        { property: 'rolloutPercent', constraints: expect.arrayContaining(['isInt']) },
      ]);
    });

    it('should reject unknown properties when whitelisting', async () => {
      const errors = await validateDto({ unknownField: true });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'unknownField',
          constraints: expect.arrayContaining(['whitelistValidation']),
        },
      ]);
    });

    it('should reject an immutable key field when whitelisting', async () => {
      const errors = await validateDto({ key: 'new_payment_flow' });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'key',
          constraints: expect.arrayContaining(['whitelistValidation']),
        },
      ]);
    });
  });

  describe('transformations', () => {
    it('should coerce a numeric string rolloutPercent to a number', async () => {
      const dto = plainToInstance(UpdateFeatureFlagDto, {
        rolloutPercent: '42',
      });

      expect(dto.rolloutPercent).toBe(42);
      expect(typeof dto.rolloutPercent).toBe('number');
      await expect(validate(dto as object)).resolves.toHaveLength(0);
    });

    it('should parse a JSON string metadata into an object', async () => {
      const dto = plainToInstance(UpdateFeatureFlagDto, {
        metadata: '{"variant":"A"}',
      });

      expect(dto.metadata).toEqual({ variant: 'A' });
      await expect(validate(dto as object)).resolves.toHaveLength(0);
    });

    it('should keep an object metadata unchanged', async () => {
      const metadata = { variant: 'B', minVersion: '2.1.0' };
      const dto = plainToInstance(UpdateFeatureFlagDto, { metadata });

      expect(dto.metadata).toEqual(metadata);
      await expect(validate(dto as object)).resolves.toHaveLength(0);
    });
  });
});
