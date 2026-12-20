import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EvaluateFeatureFlagDto } from './evaluate-feature-flag.dto';

const VALID_UUID = '123e4567-e89b-12d3-a456-426614174000';

const createDto = (plain: Record<string, unknown>): EvaluateFeatureFlagDto =>
  plainToInstance(EvaluateFeatureFlagDto, plain);

const getErrorProperties = async (
  plain: Record<string, unknown>,
): Promise<string[]> => {
  const errors = await validate(createDto(plain));
  return errors.map((e) => e.property).sort();
};

describe('EvaluateFeatureFlagDto', () => {
  describe('valid payloads', () => {
    it('accepts an empty payload since both fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.userId).toBeUndefined();
      expect(dto.role).toBeUndefined();
    });

    it('accepts a payload with only userId', async () => {
      const dto = createDto({ userId: VALID_UUID });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.userId).toBe(VALID_UUID);
      expect(dto.role).toBeUndefined();
    });

    it('accepts a payload with only role', async () => {
      const dto = createDto({ role: 'STUDENT' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.role).toBe('STUDENT');
      expect(dto.userId).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({ userId: VALID_UUID, role: 'INSTRUCTOR' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.userId).toBe(VALID_UUID);
      expect(dto.role).toBe('INSTRUCTOR');
    });

    it('accepts documented role values STUDENT, INSTRUCTOR and ADMIN', async () => {
      for (const role of ['STUDENT', 'INSTRUCTOR', 'ADMIN']) {
        const errors = await validate(createDto({ role }));
        expect(errors).toHaveLength(0);
      }
    });

    it('accepts an empty string role as a string value', async () => {
      const errors = await validate(createDto({ role: '' }));
      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('rejects a malformed userId', async () => {
      expect(await getErrorProperties({ userId: 'not-a-uuid' })).toEqual([
        'userId',
      ]);
    });

    it('rejects a userId that is not a string', async () => {
      expect(await getErrorProperties({ userId: 12345 })).toEqual(['userId']);
    });

    it('rejects a role that is not a string', async () => {
      expect(await getErrorProperties({ role: 42 })).toEqual(['role']);
    });

    it('rejects a role provided as an object', async () => {
      expect(await getErrorProperties({ role: { name: 'ADMIN' } })).toEqual([
        'role',
      ]);
    });

    it('reports both fields when both are malformed', async () => {
      expect(
        await getErrorProperties({ userId: 'bad', role: ['ADMIN'] }),
      ).toEqual(['role', 'userId']);
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable through plainToInstance', async () => {
      const dto = createDto({ userId: VALID_UUID, role: 'ADMIN' });

      expect(dto).toBeInstanceOf(EvaluateFeatureFlagDto);
      expect(dto.userId).toBe(VALID_UUID);
      expect(dto.role).toBe('ADMIN');
      expect(await validate(dto)).toHaveLength(0);
    });

    it('leaves omitted optional fields undefined', () => {
      const dto = createDto({});

      expect(dto.userId).toBeUndefined();
      expect(dto.role).toBeUndefined();
    });
  });
});
