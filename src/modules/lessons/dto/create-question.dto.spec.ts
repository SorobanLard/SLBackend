import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateQuestionDto } from './create-question.dto';

describe('CreateQuestionDto', () => {
  const validPayload = {
    title: 'How do I stake XLM?',
    content: 'I would like to know the steps to stake XLM on the network.',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateQuestionDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with a valid title and content', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes at the documented minimum lengths', async () => {
      const errors = await validateDto({ title: 'abc', content: 'abcde' });

      expect(errors).toHaveLength(0);
    });

    it('passes at the documented maximum lengths', async () => {
      const errors = await validateDto({
        title: 'a'.repeat(200),
        content: 'b'.repeat(5000),
      });

      expect(errors).toHaveLength(0);
    });

    it('keeps the plain payload values stable after transformation', async () => {
      const dto = plainToInstance(CreateQuestionDto, validPayload);

      expect(dto.title).toBe(validPayload.title);
      expect(dto.content).toBe(validPayload.content);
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

    it('fails when content is missing', async () => {
      const { content, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when title is not a string', async () => {
      const errors = await validateDto({ ...validPayload, title: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when content is not a string', async () => {
      const errors = await validateDto({ ...validPayload, content: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when title is shorter than 3 characters', async () => {
      const errors = await validateDto({ ...validPayload, title: 'ab' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('minLength');
    });

    it('fails when title is longer than 200 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        title: 'a'.repeat(201),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });

    it('fails when content is shorter than 5 characters', async () => {
      const errors = await validateDto({ ...validPayload, content: 'abcd' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('minLength');
    });

    it('fails when content is longer than 5000 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        content: 'b'.repeat(5001),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });

    it('fails when title is an empty string', async () => {
      const errors = await validateDto({ ...validPayload, title: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when content is an empty string', async () => {
      const errors = await validateDto({ ...validPayload, content: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });
  });
});
