import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AutosaveCourseDto } from './autosave-course.dto';

describe('AutosaveCourseDto (Issue #530)', () => {
  const createDto = (plain: Record<string, unknown>): AutosaveCourseDto =>
    plainToInstance(AutosaveCourseDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const errors = await validate(createDto(plain));
    return errors.map((e) => e.property).sort();
  };

  describe('valid payloads', () => {
    it('accepts a minimal payload with only data', async () => {
      const dto = createDto({ data: { title: 'Advanced Tailoring' } });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.data).toEqual({ title: 'Advanced Tailoring' });
      expect(dto.courseId).toBeUndefined();
      expect(dto.draftId).toBeUndefined();
      expect(dto.title).toBeUndefined();
      expect(dto.version).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        courseId: 'COURSE-TAILORING-001',
        draftId: 'draft-uuid-123',
        title: 'Advanced Tailoring & Pattern Making',
        data: { title: 'Advanced Tailoring', category: 'Tailoring', modules: [] },
        version: 3,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('COURSE-TAILORING-001');
      expect(dto.draftId).toBe('draft-uuid-123');
      expect(dto.title).toBe('Advanced Tailoring & Pattern Making');
      expect(dto.data).toEqual({
        title: 'Advanced Tailoring',
        category: 'Tailoring',
        modules: [],
      });
      expect(dto.version).toBe(3);
    });

    it('accepts an empty object as data', async () => {
      const dto = createDto({ data: {} });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.data).toEqual({});
    });

    it('accepts the minimum allowed version (1)', async () => {
      const dto = createDto({ data: {}, version: 1 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.version).toBe(1);
    });

    it('accepts a large version value', async () => {
      const dto = createDto({ data: {}, version: 9999 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.version).toBe(9999);
    });

    it('accepts nested data structures', async () => {
      const data = {
        title: 'Tailoring',
        modules: [{ id: 'm1', lessons: [{ id: 'l1', duration: 12 }] }],
        meta: { draft: true, tags: ['sewing'] },
      };
      const dto = createDto({ data });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.data).toEqual(data);
    });
  });

  describe('required fields', () => {
    it('rejects a payload missing data', async () => {
      expect(await getErrorProperties({})).toEqual(['data']);
    });

    it('rejects a null data value', async () => {
      expect(await getErrorProperties({ data: null })).toEqual(['data']);
    });

    it('rejects a non-object data value (string)', async () => {
      expect(await getErrorProperties({ data: 'not-an-object' })).toEqual([
        'data',
      ]);
    });

    it('rejects a non-object data value (number)', async () => {
      expect(await getErrorProperties({ data: 42 })).toEqual(['data']);
    });

    it('rejects a non-object data value (array)', async () => {
      expect(await getErrorProperties({ data: [] })).toEqual(['data']);
    });
  });

  describe('optional field validation', () => {
    it('rejects a non-string courseId', async () => {
      expect(await getErrorProperties({ data: {}, courseId: 123 })).toEqual([
        'courseId',
      ]);
    });

    it('rejects a non-string draftId', async () => {
      expect(await getErrorProperties({ data: {}, draftId: 123 })).toEqual([
        'draftId',
      ]);
    });

    it('rejects a non-string title', async () => {
      expect(await getErrorProperties({ data: {}, title: 123 })).toEqual([
        'title',
      ]);
    });

    it('rejects a non-integer version', async () => {
      expect(await getErrorProperties({ data: {}, version: 1.5 })).toEqual([
        'version',
      ]);
    });

    it('rejects a string version', async () => {
      expect(await getErrorProperties({ data: {}, version: '1' })).toEqual([
        'version',
      ]);
    });

    it('rejects a version below the minimum (0)', async () => {
      expect(await getErrorProperties({ data: {}, version: 0 })).toEqual([
        'version',
      ]);
    });

    it('rejects a negative version', async () => {
      expect(await getErrorProperties({ data: {}, version: -5 })).toEqual([
        'version',
      ]);
    });

    it('reports all invalid fields at once', async () => {
      expect(
        await getErrorProperties({
          courseId: 1,
          draftId: 2,
          title: 3,
          version: 0,
        }),
      ).toEqual(['courseId', 'data', 'draftId', 'title', 'version']);
    });
  });

  describe('transformations', () => {
    it('preserves provided values without coercion', async () => {
      const dto = createDto({
        courseId: 'COURSE-1',
        draftId: 'draft-1',
        title: 'Draft title',
        data: { a: 1 },
        version: 2,
      });

      expect(dto).toBeInstanceOf(AutosaveCourseDto);
      expect(dto.courseId).toBe('COURSE-1');
      expect(dto.draftId).toBe('draft-1');
      expect(dto.title).toBe('Draft title');
      expect(dto.data).toEqual({ a: 1 });
      expect(dto.version).toBe(2);
    });

    it('leaves omitted optional fields undefined', async () => {
      const dto = createDto({ data: { a: 1 } });

      expect(dto.courseId).toBeUndefined();
      expect(dto.draftId).toBeUndefined();
      expect(dto.title).toBeUndefined();
      expect(dto.version).toBeUndefined();
    });
  });
});
