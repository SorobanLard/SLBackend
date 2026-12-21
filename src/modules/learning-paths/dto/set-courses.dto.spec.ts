import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SetPathCoursesDto } from './set-courses.dto';

describe('SetPathCoursesDto', () => {
  const validPayload = {
    courseIds: ['course-101', 'course-102', 'course-103'],
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(SetPathCoursesDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with a representative ordered course list', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with a single course id (minimum size of 1)', async () => {
      const errors = await validateDto({ courseIds: ['course-101'] });

      expect(errors).toHaveLength(0);
    });

    it('passes with 50 course ids (maximum size of 50)', async () => {
      const courseIds = Array.from({ length: 50 }, (_, i) => `course-${i}`);

      const errors = await validateDto({ courseIds });

      expect(errors).toHaveLength(0);
    });
  });

  describe('required field', () => {
    it('rejects a payload without courseIds', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseIds');
    });

    it('rejects an empty courseIds array (below minimum size of 1)', async () => {
      const errors = await validateDto({ courseIds: [] });

      expect(getConstraintProperties(errors)).toContain('arrayMinSize');
    });

    it('rejects 51 course ids (above maximum size of 50)', async () => {
      const courseIds = Array.from({ length: 51 }, (_, i) => `course-${i}`);

      const errors = await validateDto({ courseIds });

      expect(getConstraintProperties(errors)).toContain('arrayMaxSize');
    });
  });

  describe('malformed values', () => {
    it('rejects a non-array courseIds value', async () => {
      const errors = await validateDto({ courseIds: 'course-101' });

      expect(getConstraintProperties(errors)).toContain('isArray');
    });

    it('rejects non-string entries inside courseIds', async () => {
      const errors = await validateDto({ courseIds: ['course-101', 42] });

      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('rejects null entries inside courseIds', async () => {
      const errors = await validateDto({ courseIds: [null] });

      expect(getConstraintProperties(errors)).toContain('isString');
    });
  });

  describe('transformations', () => {
    it('keeps provided values and order stable after plainToInstance', () => {
      const dto = plainToInstance(SetPathCoursesDto, validPayload);

      expect(dto.courseIds).toEqual(['course-101', 'course-102', 'course-103']);
    });
  });
});
