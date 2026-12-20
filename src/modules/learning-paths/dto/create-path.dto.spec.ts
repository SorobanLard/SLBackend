import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePathDto } from './create-path.dto';

describe('CreatePathDto', () => {
  const validPayload = {
    title: 'Fashion Design Track',
    description:
      'From pattern drafting to launching your own tailoring brand.',
    thumbnailUrl: 'https://cdn.sorobanlard.com/paths/fashion.jpg',
    courseIds: ['course-101', 'course-102'],
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreatePathDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with all fields provided', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with only the required title', async () => {
      const errors = await validateDto({ title: 'Fashion Design Track' });

      expect(errors).toHaveLength(0);
    });

    it('passes with an empty courseIds array', async () => {
      const errors = await validateDto({ ...validPayload, courseIds: [] });

      expect(errors).toHaveLength(0);
    });

    it('passes with a title at the minimum length of 3', async () => {
      const errors = await validateDto({ title: 'abc' });

      expect(errors).toHaveLength(0);
    });

    it('passes with a title at the maximum length of 120', async () => {
      const errors = await validateDto({ title: 'a'.repeat(120) });

      expect(errors).toHaveLength(0);
    });

    it('passes with a description at the maximum length of 2000', async () => {
      const errors = await validateDto({
        ...validPayload,
        description: 'a'.repeat(2000),
      });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('fails when title is missing', async () => {
      const { title, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when title is empty', async () => {
      const errors = await validateDto({ ...validPayload, title: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when title is not a string', async () => {
      const errors = await validateDto({ ...validPayload, title: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when title is shorter than 3 characters', async () => {
      const errors = await validateDto({ ...validPayload, title: 'ab' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('minLength');
    });

    it('fails when title exceeds 120 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        title: 'a'.repeat(121),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });

    it('fails when description is not a string', async () => {
      const errors = await validateDto({ ...validPayload, description: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when description exceeds 2000 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        description: 'a'.repeat(2001),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });

    it('fails when thumbnailUrl is not a valid URL', async () => {
      const errors = await validateDto({
        ...validPayload,
        thumbnailUrl: 'not-a-url',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('thumbnailUrl');
      expect(getConstraintProperties(errors)).toContain('isUrl');
    });

    it('fails when courseIds is not an array', async () => {
      const errors = await validateDto({
        ...validPayload,
        courseIds: 'course-101',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseIds');
      expect(getConstraintProperties(errors)).toContain('isArray');
    });

    it('fails when courseIds contains non-string entries', async () => {
      const errors = await validateDto({
        ...validPayload,
        courseIds: ['course-101', 102],
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseIds');
      expect(getConstraintProperties(errors)).toContain('isString');
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable after plainToInstance', () => {
      const dto = plainToInstance(CreatePathDto, validPayload);

      expect(dto).toBeInstanceOf(CreatePathDto);
      expect(dto.title).toBe(validPayload.title);
      expect(dto.description).toBe(validPayload.description);
      expect(dto.thumbnailUrl).toBe(validPayload.thumbnailUrl);
      expect(dto.courseIds).toEqual(validPayload.courseIds);
    });

    it('leaves optional fields undefined when omitted', () => {
      const dto = plainToInstance(CreatePathDto, {
        title: 'Fashion Design Track',
      });

      expect(dto.description).toBeUndefined();
      expect(dto.thumbnailUrl).toBeUndefined();
      expect(dto.courseIds).toBeUndefined();
    });
  });
});
