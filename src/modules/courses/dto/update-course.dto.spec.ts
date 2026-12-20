import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateCourseDto } from './update-course.dto';

describe('UpdateCourseDto (Issue #534)', () => {
  const createDto = (plain: Record<string, unknown>): UpdateCourseDto =>
    plainToInstance(UpdateCourseDto, plain);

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
      expect(dto.price).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        title: 'Intro to Stellar',
        description: 'A beginner course',
        category: 'blockchain',
        level: 'beginner',
        language: 'en',
        thumbnailUrl: 'https://example.com/thumb.png',
        previewVideoUrl: 'https://example.com/preview.mp4',
        price: 49.99,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe('Intro to Stellar');
      expect(dto.description).toBe('A beginner course');
      expect(dto.category).toBe('blockchain');
      expect(dto.level).toBe('beginner');
      expect(dto.language).toBe('en');
      expect(dto.thumbnailUrl).toBe('https://example.com/thumb.png');
      expect(dto.previewVideoUrl).toBe('https://example.com/preview.mp4');
      expect(dto.price).toBe(49.99);
    });

    it('accepts a single optional field', async () => {
      const dto = createDto({ title: 'Only title' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe('Only title');
    });

    it('accepts the minimum allowed price (0)', async () => {
      const dto = createDto({ price: 0 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.price).toBe(0);
    });

    it('accepts an empty string for string fields', async () => {
      const dto = createDto({ description: '' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.description).toBe('');
    });
  });

  describe('failure path', () => {
    it('rejects non-string title', async () => {
      expect(await getErrorProperties({ title: 123 })).toEqual(['title']);
    });

    it('rejects non-string description', async () => {
      expect(await getErrorProperties({ description: true })).toEqual([
        'description',
      ]);
    });

    it('rejects non-string category', async () => {
      expect(await getErrorProperties({ category: ['a'] })).toEqual([
        'category',
      ]);
    });

    it('rejects non-string level', async () => {
      expect(await getErrorProperties({ level: 1 })).toEqual(['level']);
    });

    it('rejects non-string language', async () => {
      expect(await getErrorProperties({ language: {} })).toEqual(['language']);
    });

    it('rejects non-string thumbnailUrl', async () => {
      expect(await getErrorProperties({ thumbnailUrl: 42 })).toEqual([
        'thumbnailUrl',
      ]);
    });

    it('rejects non-string previewVideoUrl', async () => {
      expect(await getErrorProperties({ previewVideoUrl: 42 })).toEqual([
        'previewVideoUrl',
      ]);
    });

    it('rejects a negative price', async () => {
      expect(await getErrorProperties({ price: -1 })).toEqual(['price']);
    });

    it('rejects a non-numeric price', async () => {
      expect(await getErrorProperties({ price: 'free' })).toEqual(['price']);
    });

    it('reports every invalid field at once', async () => {
      expect(
        await getErrorProperties({
          title: 1,
          description: 2,
          category: 3,
          level: 4,
          language: 5,
          thumbnailUrl: 6,
          previewVideoUrl: 7,
          price: -5,
        }),
      ).toEqual([
        'category',
        'description',
        'language',
        'level',
        'previewVideoUrl',
        'price',
        'thumbnailUrl',
        'title',
      ]);
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable and leaves omitted fields undefined', async () => {
      const dto = createDto({ title: 'Stable', price: 10 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.title).toBe('Stable');
      expect(dto.price).toBe(10);
      expect(dto.category).toBeUndefined();
      expect(dto.language).toBeUndefined();
    });
  });
});
