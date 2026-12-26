import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AddToWishlistDto } from './add-to-wishlist.dto';

describe('AddToWishlistDto', () => {
  const validPayload = {
    courseId: 'course-uuid',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(AddToWishlistDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with a representative courseId', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with a UUID-formatted courseId', async () => {
      const errors = await validateDto({
        courseId: '3f2b8c1e-9d4a-4b6f-8e2a-1c7d5e9f0a12',
      });

      expect(errors).toHaveLength(0);
    });

    it('passes with a single-character courseId (minimum non-empty boundary)', async () => {
      const errors = await validateDto({ courseId: 'c' });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('fails when courseId is missing', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when courseId is an empty string', async () => {
      const errors = await validateDto({ courseId: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when courseId is null', async () => {
      const errors = await validateDto({ courseId: null });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toEqual(
        expect.arrayContaining(['isString', 'isNotEmpty']),
      );
    });

    it('fails when courseId is a number', async () => {
      const errors = await validateDto({ courseId: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when courseId is an array', async () => {
      const errors = await validateDto({ courseId: ['course-uuid'] });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when courseId is an object', async () => {
      const errors = await validateDto({ courseId: { id: 'course-uuid' } });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });
  });

  describe('transformations', () => {
    it('keeps the courseId value stable after plainToInstance', () => {
      const dto = plainToInstance(AddToWishlistDto, validPayload);

      expect(dto).toBeInstanceOf(AddToWishlistDto);
      expect(dto.courseId).toBe(validPayload.courseId);
    });
  });
});
