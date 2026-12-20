import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateModuleDto } from './create-module.dto';

describe('CreateModuleDto (Issue #563)', () => {
  const createDto = (plain: Record<string, unknown>): CreateModuleDto =>
    plainToInstance(CreateModuleDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts a full valid payload', async () => {
      const dto = createDto({
        courseId: 'course-uuid-1',
        title: 'Module 1: Introduction',
        position: 1,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('course-uuid-1');
      expect(dto.title).toBe('Module 1: Introduction');
      expect(dto.position).toBe(1);
    });

    it('accepts the minimum allowed position (0)', async () => {
      const dto = createDto({
        courseId: 'course-uuid-1',
        title: 'Module 0',
        position: 0,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.position).toBe(0);
    });

    it('accepts a large position value', async () => {
      const dto = createDto({
        courseId: 'course-uuid-1',
        title: 'Module 999',
        position: 999,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.position).toBe(999);
    });

    it('keeps the plain payload values stable after transformation', async () => {
      const plain = {
        courseId: 'course-uuid-1',
        title: 'Module 1: Introduction',
        position: 3,
      };
      const dto = createDto(plain);
      await validate(dto);

      expect(dto).toEqual(plain);
    });
  });

  describe('required fields', () => {
    it('rejects an empty payload', async () => {
      const props = await getErrorProperties({});
      expect(props).toEqual(['courseId', 'position', 'title']);
    });

    it('rejects a missing courseId', async () => {
      const props = await getErrorProperties({
        title: 'Module 1',
        position: 1,
      });
      expect(props).toEqual(['courseId']);
    });

    it('rejects a missing title', async () => {
      const props = await getErrorProperties({
        courseId: 'course-uuid-1',
        position: 1,
      });
      expect(props).toEqual(['title']);
    });

    it('rejects a missing position', async () => {
      const props = await getErrorProperties({
        courseId: 'course-uuid-1',
        title: 'Module 1',
      });
      expect(props).toEqual(['position']);
    });

    it('rejects empty strings for courseId and title', async () => {
      const props = await getErrorProperties({
        courseId: '',
        title: '',
        position: 1,
      });
      expect(props).toEqual(['courseId', 'title']);
    });
  });

  describe('malformed values', () => {
    it('rejects a non-string courseId', async () => {
      const props = await getErrorProperties({
        courseId: 123,
        title: 'Module 1',
        position: 1,
      });
      expect(props).toEqual(['courseId']);
    });

    it('rejects a non-string title', async () => {
      const props = await getErrorProperties({
        courseId: 'course-uuid-1',
        title: 42,
        position: 1,
      });
      expect(props).toEqual(['title']);
    });

    it('rejects a negative position', async () => {
      const props = await getErrorProperties({
        courseId: 'course-uuid-1',
        title: 'Module 1',
        position: -1,
      });
      expect(props).toEqual(['position']);
    });

    it('rejects a non-integer position', async () => {
      const props = await getErrorProperties({
        courseId: 'course-uuid-1',
        title: 'Module 1',
        position: 1.5,
      });
      expect(props).toEqual(['position']);
    });

    it('rejects a string position', async () => {
      const props = await getErrorProperties({
        courseId: 'course-uuid-1',
        title: 'Module 1',
        position: '1',
      });
      expect(props).toEqual(['position']);
    });
  });
});
