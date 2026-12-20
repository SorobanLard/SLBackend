import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateCourseDto } from './create-course.dto';

describe('CreateCourseDto', () => {
  const validPayload = {
    courseId: 'COURSE-TAILORING-001',
    title: 'Professional Tailoring from Scratch',
    category: 'Tailoring',
    price: 50,
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateCourseDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with required fields only', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with all optional fields provided', async () => {
      const errors = await validateDto({
        ...validPayload,
        description: 'Learn tailoring from scratch',
        level: 'Beginner',
        language: 'English',
        thumbnailUrl: 'https://example.com/thumb.png',
        previewVideoUrl: 'https://example.com/preview.mp4',
        platformFeePercent: 20,
      });

      expect(errors).toHaveLength(0);
    });

    it('accepts boundary values for price and platformFeePercent', async () => {
      expect(await validateDto({ ...validPayload, price: 0 })).toHaveLength(0);
      expect(
        await validateDto({ ...validPayload, platformFeePercent: 0 }),
      ).toHaveLength(0);
      expect(
        await validateDto({ ...validPayload, platformFeePercent: 100 }),
      ).toHaveLength(0);
    });

    it('keeps provided values unchanged after transformation', async () => {
      const dto = plainToInstance(CreateCourseDto, {
        ...validPayload,
        platformFeePercent: 20,
      });

      expect(dto.courseId).toBe('COURSE-TAILORING-001');
      expect(dto.price).toBe(50);
      expect(dto.platformFeePercent).toBe(20);
    });
  });

  describe('invalid payloads', () => {
    it.each(['courseId', 'title', 'category', 'price'])(
      'fails when required field %s is missing',
      async (field) => {
        const payload = { ...validPayload } as Record<string, unknown>;
        delete payload[field];
        const errors = await validateDto(payload);

        expect(errors).toHaveLength(1);
        expect(errors[0].property).toBe(field);
      },
    );

    it('fails when courseId is empty', async () => {
      const errors = await validateDto({ ...validPayload, courseId: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when title is not a string', async () => {
      const errors = await validateDto({ ...validPayload, title: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when category is empty', async () => {
      const errors = await validateDto({ ...validPayload, category: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('category');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when price is negative', async () => {
      const errors = await validateDto({ ...validPayload, price: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('price');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when price is not a number', async () => {
      const errors = await validateDto({ ...validPayload, price: '50' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('price');
      expect(getConstraintProperties(errors)).toContain('isNumber');
    });

    it('fails when platformFeePercent is not an integer', async () => {
      const errors = await validateDto({
        ...validPayload,
        platformFeePercent: 12.5,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('platformFeePercent');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when platformFeePercent is out of range', async () => {
      const below = await validateDto({
        ...validPayload,
        platformFeePercent: -1,
      });
      const above = await validateDto({
        ...validPayload,
        platformFeePercent: 101,
      });

      expect(below).toHaveLength(1);
      expect(getConstraintProperties(below)).toContain('min');
      expect(above).toHaveLength(1);
      expect(getConstraintProperties(above)).toContain('max');
    });

    it('fails when optional string fields are not strings', async () => {
      const errors = await validateDto({
        ...validPayload,
        description: 42,
        level: 42,
        language: 42,
        thumbnailUrl: 42,
        previewVideoUrl: 42,
      });

      expect(errors).toHaveLength(5);
      expect(getConstraintProperties(errors)).toEqual(
        expect.arrayContaining(['isString']),
      );
    });
  });
});
