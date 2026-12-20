import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateFeatureFlagDto } from './create-feature-flag.dto';

const validateDto = async (
  payload: unknown,
  options: { whitelist?: boolean; forbidNonWhitelisted?: boolean } = {
    whitelist: true,
    forbidNonWhitelisted: true,
  },
) => {
  const instance = plainToInstance(CreateFeatureFlagDto, payload);
  return validate(instance as object, options);
};

const constraintProperties = (
  errors: { property: string; constraints?: Record<string, string> }[],
) =>
  errors.map((error) => ({
    property: error.property,
    constraints: Object.keys(error.constraints ?? {}),
  }));

describe('CreateFeatureFlagDto', () => {
  describe('valid payloads', () => {
    it('should pass with a minimal payload containing only key', async () => {
      const errors = await validateDto({ key: 'new_payment_flow' });

      expect(errors).toHaveLength(0);
    });

    it('should pass with a fully populated payload', async () => {
      const errors = await validateDto({
        key: 'new_payment_flow',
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
      const errors = await validateDto({
        key: 'no_role_restriction',
        allowedRoles: [],
      });

      expect(errors).toHaveLength(0);
    });

    it('should accept an empty description', async () => {
      const errors = await validateDto({ key: 'empty_desc', description: '' });

      expect(errors).toHaveLength(0);
    });
  });

  describe('required fields', () => {
    it('should reject a payload without key', async () => {
      const errors = await validateDto({ enabled: true });

      expect(constraintProperties(errors)).toEqual([
        { property: 'key', constraints: expect.arrayContaining(['isString']) },
      ]);
    });

    it('should reject a non-string key', async () => {
      const errors = await validateDto({ key: 123 });

      expect(constraintProperties(errors)).toEqual([
        { property: 'key', constraints: expect.arrayContaining(['isString']) },
      ]);
    });

    it('should reject an empty key', async () => {
      const errors = await validateDto({ key: '' });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'key',
          constraints: expect.arrayContaining(['length']),
        },
      ]);
    });
  });

  describe('boundary values', () => {
    it('should accept a key of length 1', async () => {
      const errors = await validateDto({ key: 'a' });

      expect(errors).toHaveLength(0);
    });

    it('should accept a key of length 100', async () => {
      const errors = await validateDto({ key: 'a'.repeat(100) });

      expect(errors).toHaveLength(0);
    });

    it('should reject a key longer than 100 characters', async () => {
      const errors = await validateDto({ key: 'a'.repeat(101) });

      expect(constraintProperties(errors)).toEqual([
        { property: 'key', constraints: expect.arrayContaining(['length']) },
      ]);
    });

    it('should accept a description of length 500', async () => {
      const errors = await validateDto({
        key: 'long_desc',
        description: 'd'.repeat(500),
      });

      expect(errors).toHaveLength(0);
    });

    it('should reject a description longer than 500 characters', async () => {
      const errors = await validateDto({
        key: 'long_desc',
        description: 'd'.repeat(501),
      });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'description',
          constraints: expect.arrayContaining(['length']),
        },
      ]);
    });

    it('should accept rolloutPercent of 0', async () => {
      const errors = await validateDto({ key: 'rollout_min', rolloutPercent: 0 });

      expect(errors).toHaveLength(0);
    });

    it('should accept rolloutPercent of 100', async () => {
      const errors = await validateDto({
        key: 'rollout_max',
        rolloutPercent: 100,
      });

      expect(errors).toHaveLength(0);
    });

    it('should reject rolloutPercent below 0', async () => {
      const errors = await validateDto({
        key: 'rollout_low',
        rolloutPercent: -1,
      });

      expect(constraintProperties(errors)).toEqual([
        { property: 'rolloutPercent', constraints: expect.arrayContaining(['min']) },
      ]);
    });

    it('should reject rolloutPercent above 100', async () => {
      const errors = await validateDto({
        key: 'rollout_high',
        rolloutPercent: 101,
      });

      expect(constraintProperties(errors)).toEqual([
        { property: 'rolloutPercent', constraints: expect.arrayContaining(['max']) },
      ]);
    });
  });

  describe('malformed values', () => {
    it('should reject a key with uppercase characters', async () => {
      const errors = await validateDto({ key: 'NewPaymentFlow' });

      expect(constraintProperties(errors)).toEqual([
        { property: 'key', constraints: expect.arrayContaining(['matches']) },
      ]);
    });

    it('should reject a key with hyphens or spaces', async () => {
      const errors = await validateDto({ key: 'new-payment flow' });

      expect(constraintProperties(errors)).toEqual([
        { property: 'key', constraints: expect.arrayContaining(['matches']) },
      ]);
    });

    it('should reject a non-boolean enabled value', async () => {
      const errors = await validateDto({ key: 'flag', enabled: 'yes' });

      expect(constraintProperties(errors)).toEqual([
        { property: 'enabled', constraints: expect.arrayContaining(['isBoolean']) },
      ]);
    });

    it('should reject a non-integer rolloutPercent', async () => {
      const errors = await validateDto({
        key: 'flag',
        rolloutPercent: 12.5,
      });

      expect(constraintProperties(errors)).toEqual([
        { property: 'rolloutPercent', constraints: expect.arrayContaining(['isInt']) },
      ]);
    });

    it('should reject a non-array allowedRoles value', async () => {
      const errors = await validateDto({ key: 'flag', allowedRoles: 'ADMIN' });

      expect(constraintProperties(errors)).toEqual([
        { property: 'allowedRoles', constraints: expect.arrayContaining(['isArray']) },
      ]);
    });

    it('should reject non-string entries in allowedRoles', async () => {
      const errors = await validateDto({
        key: 'flag',
        allowedRoles: ['ADMIN', 42],
      });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'allowedRoles',
          constraints: expect.arrayContaining(['isString']),
        },
      ]);
    });

    it('should reject non-string entries in allowedUserIds', async () => {
      const errors = await validateDto({
        key: 'flag',
        allowedUserIds: [123],
      });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'allowedUserIds',
          constraints: expect.arrayContaining(['isString']),
        },
      ]);
    });

    it('should reject unknown properties when whitelisting', async () => {
      const errors = await validateDto({ key: 'flag', unknownField: true });

      expect(constraintProperties(errors)).toEqual([
        {
          property: 'unknownField',
          constraints: expect.arrayContaining(['whitelistValidation']),
        },
      ]);
    });
  });

  describe('transformations', () => {
    it('should coerce a numeric string rolloutPercent to a number', async () => {
      const dto = plainToInstance(CreateFeatureFlagDto, {
        key: 'flag',
        rolloutPercent: '42',
      });

      expect(dto.rolloutPercent).toBe(42);
      expect(typeof dto.rolloutPercent).toBe('number');
      await expect(validate(dto as object)).resolves.toHaveLength(0);
    });

    it('should parse a JSON string metadata into an object', async () => {
      const dto = plainToInstance(CreateFeatureFlagDto, {
        key: 'flag',
        metadata: '{"variant":"A"}',
      });

      expect(dto.metadata).toEqual({ variant: 'A' });
      await expect(validate(dto as object)).resolves.toHaveLength(0);
    });

    it('should keep an object metadata unchanged', async () => {
      const metadata = { variant: 'B', minVersion: '2.1.0' };
      const dto = plainToInstance(CreateFeatureFlagDto, {
        key: 'flag',
        metadata,
      });

      expect(dto.metadata).toEqual(metadata);
      await expect(validate(dto as object)).resolves.toHaveLength(0);
    });
  });
});
