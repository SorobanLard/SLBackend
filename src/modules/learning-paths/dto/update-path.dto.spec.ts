import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdatePathDto } from './update-path.dto';

describe('UpdatePathDto (Issue #560)', () => {
  const createDto = (plain: Record<string, unknown>): UpdatePathDto =>
    plainToInstance(UpdatePathDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty payload (all fields optional)', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBeUndefined();
      expect(dto.description).toBeUndefined();
      expect(dto.thumbnailUrl).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        title: 'Fashion Design Track',
        description: 'From pattern drafting to launching your own brand.',
        thumbnailUrl: 'https://cdn.example.com/path.png',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe('Fashion Design Track');
      expect(dto.description).toBe(
        'From pattern drafting to launching your own brand.',
      );
      expect(dto.thumbnailUrl).toBe('https://cdn.example.com/path.png');
    });

    it('accepts a payload with only title', async () => {
      const dto = createDto({ title: 'Design' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe('Design');
      expect(dto.description).toBeUndefined();
      expect(dto.thumbnailUrl).toBeUndefined();
    });

    it('accepts a payload with only description', async () => {
      const dto = createDto({ description: 'Updated description' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.description).toBe('Updated description');
    });

    it('accepts a payload with only thumbnailUrl', async () => {
      const dto = createDto({ thumbnailUrl: 'https://cdn.example.com/a.png' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.thumbnailUrl).toBe('https://cdn.example.com/a.png');
    });
  });

  describe('boundary values', () => {
    it('accepts the minimum title length (3)', async () => {
      const dto = createDto({ title: 'abc' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe('abc');
    });

    it('accepts the maximum title length (120)', async () => {
      const title = 'a'.repeat(120);
      const dto = createDto({ title });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe(title);
    });

    it('accepts an empty description', async () => {
      const dto = createDto({ description: '' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.description).toBe('');
    });

    it('accepts the maximum description length (2000)', async () => {
      const description = 'd'.repeat(2000);
      const dto = createDto({ description });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.description).toBe(description);
    });
  });

  describe('failure path', () => {
    it('rejects a title shorter than 3 characters', async () => {
      expect(await getErrorProperties({ title: 'ab' })).toEqual(['title']);
    });

    it('rejects a title longer than 120 characters', async () => {
      expect(await getErrorProperties({ title: 'a'.repeat(121) })).toEqual([
        'title',
      ]);
    });

    it('rejects a non-string title', async () => {
      expect(await getErrorProperties({ title: 123 })).toEqual(['title']);
    });

    it('rejects a description longer than 2000 characters', async () => {
      expect(
        await getErrorProperties({ description: 'd'.repeat(2001) }),
      ).toEqual(['description']);
    });

    it('rejects a non-string description', async () => {
      expect(await getErrorProperties({ description: 42 })).toEqual([
        'description',
      ]);
    });

    it('rejects a malformed thumbnailUrl', async () => {
      expect(await getErrorProperties({ thumbnailUrl: 'not-a-url' })).toEqual([
        'thumbnailUrl',
      ]);
    });

    it('rejects a non-string thumbnailUrl', async () => {
      expect(await getErrorProperties({ thumbnailUrl: 123 })).toEqual([
        'thumbnailUrl',
      ]);
    });

    it('reports all invalid fields at once', async () => {
      expect(
        await getErrorProperties({
          title: 'ab',
          description: 'd'.repeat(2001),
          thumbnailUrl: 'nope',
        }),
      ).toEqual(['description', 'thumbnailUrl', 'title']);
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable and leaves omitted fields undefined', async () => {
      const dto = createDto({ title: 'Stable Title' });

      expect(dto.title).toBe('Stable Title');
      expect(dto.description).toBeUndefined();
      expect(dto.thumbnailUrl).toBeUndefined();
      expect(dto).toBeInstanceOf(UpdatePathDto);
    });
  });
});
