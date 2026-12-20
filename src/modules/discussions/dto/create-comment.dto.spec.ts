import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateCommentDto } from './create-comment.dto';

describe('CreateCommentDto', () => {
  const validPayload = {
    discussionId: 'discussion-123',
    content: 'This is a valid comment.',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateCommentDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with discussionId and content', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with content at the 5000 character boundary', async () => {
      const errors = await validateDto({
        ...validPayload,
        content: 'a'.repeat(5000),
      });

      expect(errors).toHaveLength(0);
    });

    it('keeps the intended values after transformation', async () => {
      const dto = plainToInstance(CreateCommentDto, validPayload);

      expect(dto).toBeInstanceOf(CreateCommentDto);
      expect(dto.discussionId).toBe('discussion-123');
      expect(dto.content).toBe('This is a valid comment.');
    });
  });

  describe('invalid payloads', () => {
    it('fails when discussionId is missing', async () => {
      const { discussionId, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('discussionId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when discussionId is not a string', async () => {
      const errors = await validateDto({ ...validPayload, discussionId: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('discussionId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when discussionId is an empty string', async () => {
      const errors = await validateDto({ ...validPayload, discussionId: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('discussionId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when content is missing', async () => {
      const { content, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when content is not a string', async () => {
      const errors = await validateDto({ ...validPayload, content: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when content is an empty string', async () => {
      const errors = await validateDto({ ...validPayload, content: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when content exceeds 5000 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        content: 'a'.repeat(5001),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('content');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });
  });
});
