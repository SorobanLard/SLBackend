import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProfileDto } from './update-profile.dto';

describe('UpdateProfileDto', () => {
  const validPayload = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    bio: 'Software engineer and lifelong learner',
    avatarUrl: 'https://example.com/avatar.jpg',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(UpdateProfileDto, payload);
    return validate(dto);
  };

  const getErrorProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] => errors.map((error) => error.property).sort();

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with a full representative payload', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with an empty payload (all fields optional)', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(0);
    });

    it.each(['name', 'email', 'bio', 'avatarUrl'])(
      'passes when only %s is provided',
      async (field) => {
        const errors = await validateDto({
          [field]: validPayload[field as keyof typeof validPayload],
        });

        expect(errors).toHaveLength(0);
      },
    );

    it('passes when optional fields are explicitly null or undefined', async () => {
      const errors = await validateDto({
        name: null,
        email: undefined,
        bio: null,
        avatarUrl: undefined,
      });

      expect(errors).toHaveLength(0);
    });

    it('passes with a name of exactly 100 characters (MaxLength boundary)', async () => {
      const errors = await validateDto({ name: 'a'.repeat(100) });

      expect(errors).toHaveLength(0);
    });

    it('passes with a bio of exactly 500 characters (MaxLength boundary)', async () => {
      const errors = await validateDto({ bio: 'b'.repeat(500) });

      expect(errors).toHaveLength(0);
    });

    it('passes with an empty-string name (no minimum length is enforced)', async () => {
      const errors = await validateDto({ name: '' });

      expect(errors).toHaveLength(0);
    });

    it('passes with an http avatarUrl', async () => {
      const errors = await validateDto({
        avatarUrl: 'http://example.com/avatar.png',
      });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('rejects a name longer than 100 characters', async () => {
      const errors = await validateDto({ name: 'a'.repeat(101) });

      expect(getErrorProperties(errors)).toEqual(['name']);
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });

    it('rejects a name that is not a string', async () => {
      const errors = await validateDto({ name: 42 });

      expect(getErrorProperties(errors)).toEqual(['name']);
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('rejects a name that is an array', async () => {
      const errors = await validateDto({ name: ['Jane'] });

      expect(getErrorProperties(errors)).toEqual(['name']);
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('rejects an email that is malformed', async () => {
      const errors = await validateDto({ email: 'not-an-email' });

      expect(getErrorProperties(errors)).toEqual(['email']);
      expect(getConstraintProperties(errors)).toContain('isEmail');
    });

    it('rejects an email that is not a string', async () => {
      const errors = await validateDto({ email: 12345 });

      expect(getErrorProperties(errors)).toEqual(['email']);
      expect(getConstraintProperties(errors)).toContain('isEmail');
    });

    it('rejects a bio longer than 500 characters', async () => {
      const errors = await validateDto({ bio: 'b'.repeat(501) });

      expect(getErrorProperties(errors)).toEqual(['bio']);
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });

    it('rejects a bio that is not a string', async () => {
      const errors = await validateDto({ bio: { text: 'hi' } });

      expect(getErrorProperties(errors)).toEqual(['bio']);
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('rejects an avatarUrl that is not a valid URL', async () => {
      const errors = await validateDto({ avatarUrl: 'not a url' });

      expect(getErrorProperties(errors)).toEqual(['avatarUrl']);
      expect(getConstraintProperties(errors)).toContain('isUrl');
    });

    it('rejects an avatarUrl with a protocol but no host', async () => {
      const errors = await validateDto({ avatarUrl: 'https://' });

      expect(getErrorProperties(errors)).toEqual(['avatarUrl']);
      expect(getConstraintProperties(errors)).toContain('isUrl');
    });

    it('rejects an empty-string email', async () => {
      const errors = await validateDto({ email: '' });

      expect(getErrorProperties(errors)).toEqual(['email']);
      expect(getConstraintProperties(errors)).toContain('isEmail');
    });

    it('reports every invalid field when several are malformed', async () => {
      const errors = await validateDto({
        name: 'a'.repeat(101),
        email: 'bad',
        bio: 'b'.repeat(501),
        avatarUrl: 'nope',
      });

      expect(getErrorProperties(errors)).toEqual([
        'avatarUrl',
        'bio',
        'email',
        'name',
      ]);
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable after plainToInstance', () => {
      const dto = plainToInstance(UpdateProfileDto, validPayload);

      expect(dto).toBeInstanceOf(UpdateProfileDto);
      expect(dto.name).toBe(validPayload.name);
      expect(dto.email).toBe(validPayload.email);
      expect(dto.bio).toBe(validPayload.bio);
      expect(dto.avatarUrl).toBe(validPayload.avatarUrl);
    });

    it('does not add properties for fields omitted from the payload', () => {
      const dto = plainToInstance(UpdateProfileDto, { name: 'Jane Doe' });

      expect(dto.name).toBe('Jane Doe');
      expect(dto.email).toBeUndefined();
      expect(dto.bio).toBeUndefined();
      expect(dto.avatarUrl).toBeUndefined();
    });

    it('keeps unknown properties at the DTO layer (no whitelist transform applied)', () => {
      const dto = plainToInstance(UpdateProfileDto, {
        name: 'Jane Doe',
        role: 'admin',
      });

      expect(dto.name).toBe('Jane Doe');
      expect((dto as unknown as Record<string, unknown>).role).toBe('admin');
    });
  });
});
