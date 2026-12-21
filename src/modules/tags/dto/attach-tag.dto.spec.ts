import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AttachTagDto } from './attach-tag.dto';

const validateDto = async (payload: Record<string, unknown>) => {
  const dto = plainToInstance(AttachTagDto, payload);
  const errors = await validate(dto);
  return { dto, errors };
};

const constraintKeys = (errors: Awaited<ReturnType<typeof validate>>) =>
  errors.flatMap((e) => Object.keys(e.constraints ?? {}));

describe('AttachTagDto', () => {
  describe('valid payloads', () => {
    it('accepts a well-formed courseId string', async () => {
      const { errors } = await validateDto({ courseId: 'course-uuid-here' });

      expect(errors).toHaveLength(0);
    });

    it('preserves the courseId value on the transformed instance', async () => {
      const { dto, errors } = await validateDto({ courseId: 'course-abc-123' });

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(AttachTagDto);
      expect(dto.courseId).toBe('course-abc-123');
    });

    it('accepts a UUID-formatted courseId', async () => {
      const { errors } = await validateDto({
        courseId: '550e8400-e29b-41d4-a716-446655440000',
      });

      expect(errors).toHaveLength(0);
    });

    it('accepts a short non-empty string as courseId', async () => {
      const { errors } = await validateDto({ courseId: 'a' });

      expect(errors).toHaveLength(0);
    });

    it('ignores unknown extra fields', async () => {
      const { errors } = await validateDto({
        courseId: 'course-uuid-here',
        unknownField: 'should-be-ignored',
      });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('fails when courseId is missing', async () => {
      const { errors } = await validateDto({});

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(constraintKeys(errors)).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString']),
      );
    });

    it('fails when courseId is not a string', async () => {
      const { errors } = await validateDto({ courseId: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(constraintKeys(errors)).toContain('isString');
    });

    it('fails when courseId is null', async () => {
      const { errors } = await validateDto({ courseId: null });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
    });

    it('fails when courseId is a boolean', async () => {
      const { errors } = await validateDto({ courseId: true });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(constraintKeys(errors)).toContain('isString');
    });
  });

  describe('edge cases', () => {
    it('fails when courseId is an empty string', async () => {
      const { errors } = await validateDto({ courseId: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(constraintKeys(errors)).toContain('isNotEmpty');
    });

    it('fails when courseId is a whitespace-only string', async () => {
      const { errors } = await validateDto({ courseId: '   ' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(constraintKeys(errors)).toContain('isNotEmpty');
    });

    it('fails when courseId is an array', async () => {
      const { errors } = await validateDto({ courseId: ['course-id'] });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(constraintKeys(errors)).toContain('isString');
    });

    it('fails when courseId is an object', async () => {
      const { errors } = await validateDto({ courseId: { id: 'course-id' } });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(constraintKeys(errors)).toContain('isString');
    });
  });
});
