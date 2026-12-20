import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateAnswerDto } from './create-answer.dto';

describe('CreateAnswerDto', () => {
  const validPayload = {
    content: 'This is a valid answer.',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateAnswerDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with a representative content string', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes at the minimum length boundary of 2 characters', async () => {
      const errors = await validateDto({ content: 'ab' });

      expect(errors).toHaveLength(0);
    });

    it('passes at the maximum length boundary of 5000 characters', async () => {
      const errors = await validateDto({ content: 'a'.repeat(5000) });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('fails when content is missing', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when content is an empty string', async () => {
      const errors = await validateDto({ content: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when content is not a string', async () => {
      const errors = await validateDto({ content: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when content is shorter than the minimum length of 2', async () => {
      const errors = await validateDto({ content: 'a' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('minLength');
    });

    it('fails when content exceeds the maximum length of 5000', async () => {
      const errors = await validateDto({ content: 'a'.repeat(5001) });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });
  });

  describe('transformations', () => {
    it('keeps the content value stable after plainToInstance', () => {
      const dto = plainToInstance(CreateAnswerDto, validPayload);

      expect(dto).toBeInstanceOf(CreateAnswerDto);
      expect(dto.content).toBe(validPayload.content);
    });
  });
});
