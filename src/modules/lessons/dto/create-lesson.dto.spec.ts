import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LessonType } from '@prisma/client';
import { CreateLessonDto } from './create-lesson.dto';

describe('CreateLessonDto', () => {
  const validPayload = {
    moduleId: 'module-uuid-1',
    title: 'Lesson 1: Tools and Materials',
    position: 1,
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateLessonDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with only the required fields', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with all optional fields provided', async () => {
      const errors = await validateDto({
        ...validPayload,
        description: 'Detailed lesson description',
        type: LessonType.VIDEO,
        videoUrl: 'https://example.com/video.mp4',
        videoDuration: 600,
        thumbnailUrl: 'https://example.com/thumb.png',
        content: 'Text content',
        resourceUrl: 'https://example.com/resource.pdf',
        isFree: true,
      });

      expect(errors).toHaveLength(0);
    });

    it.each(Object.values(LessonType))('accepts lesson type %s', async (type) => {
      const errors = await validateDto({ ...validPayload, type });

      expect(errors).toHaveLength(0);
    });

    it('keeps provided values stable after plainToInstance', () => {
      const dto = plainToInstance(CreateLessonDto, {
        ...validPayload,
        type: LessonType.QUIZ,
        videoDuration: 0,
        isFree: false,
      });

      expect(dto.moduleId).toBe('module-uuid-1');
      expect(dto.title).toBe('Lesson 1: Tools and Materials');
      expect(dto.position).toBe(1);
      expect(dto.type).toBe(LessonType.QUIZ);
      expect(dto.videoDuration).toBe(0);
      expect(dto.isFree).toBe(false);
    });
  });

  describe('boundary values', () => {
    it('accepts position of 0', async () => {
      const errors = await validateDto({ ...validPayload, position: 0 });

      expect(errors).toHaveLength(0);
    });

    it('accepts videoDuration of 0', async () => {
      const errors = await validateDto({ ...validPayload, videoDuration: 0 });

      expect(errors).toHaveLength(0);
    });

    it('rejects negative position', async () => {
      const errors = await validateDto({ ...validPayload, position: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('position');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('rejects negative videoDuration', async () => {
      const errors = await validateDto({ ...validPayload, videoDuration: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('videoDuration');
      expect(getConstraintProperties(errors)).toContain('min');
    });
  });

  describe('required fields', () => {
    it('fails when moduleId is missing', async () => {
      const { moduleId, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('moduleId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when moduleId is empty', async () => {
      const errors = await validateDto({ ...validPayload, moduleId: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('moduleId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when moduleId is not a string', async () => {
      const errors = await validateDto({ ...validPayload, moduleId: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('moduleId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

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
      const errors = await validateDto({ ...validPayload, title: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when position is missing', async () => {
      const { position, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('position');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when position is not an integer', async () => {
      const errors = await validateDto({ ...validPayload, position: 1.5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('position');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });
  });

  describe('optional fields', () => {
    it('fails when description is not a string', async () => {
      const errors = await validateDto({ ...validPayload, description: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when type is not a valid LessonType', async () => {
      const errors = await validateDto({ ...validPayload, type: 'PODCAST' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('type');
      expect(getConstraintProperties(errors)).toContain('isEnum');
    });

    it('fails when videoUrl is not a string', async () => {
      const errors = await validateDto({ ...validPayload, videoUrl: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('videoUrl');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when videoDuration is not an integer', async () => {
      const errors = await validateDto({ ...validPayload, videoDuration: 1.5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('videoDuration');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when thumbnailUrl is not a string', async () => {
      const errors = await validateDto({ ...validPayload, thumbnailUrl: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('thumbnailUrl');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when content is not a string', async () => {
      const errors = await validateDto({ ...validPayload, content: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when resourceUrl is not a string', async () => {
      const errors = await validateDto({ ...validPayload, resourceUrl: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('resourceUrl');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when isFree is not a boolean', async () => {
      const errors = await validateDto({ ...validPayload, isFree: 'yes' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('isFree');
      expect(getConstraintProperties(errors)).toContain('isBoolean');
    });
  });
});
