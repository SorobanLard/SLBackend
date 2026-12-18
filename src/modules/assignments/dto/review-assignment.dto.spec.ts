import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReviewAssignmentDto } from './review-assignment.dto';

describe('ReviewAssignmentDto', () => {
  const createDto = (payload: Record<string, unknown>): ReviewAssignmentDto =>
    plainToInstance(ReviewAssignmentDto, payload);

  const getErrorProperties = async (
    payload: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(payload);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  describe('success path', () => {
    it('should validate with approved=true and a valid feedback string', async () => {
      const dto = createDto({ approved: true, feedback: 'Looks good to me.' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(ReviewAssignmentDto);
      expect(dto.approved).toBe(true);
      expect(dto.feedback).toBe('Looks good to me.');
    });

    it('should validate with approved=false and a valid feedback string', async () => {
      const dto = createDto({
        approved: false,
        feedback: 'Needs more detail in the summary.',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(ReviewAssignmentDto);
      expect(dto.approved).toBe(false);
      expect(dto.feedback).toBe('Needs more detail in the summary.');
    });
  });

  describe('invalid input', () => {
    it('should fail when approved is missing', async () => {
      const properties = await getErrorProperties({ feedback: 'Valid feedback' });

      expect(properties).toEqual(['approved']);
    });

    it('should fail when approved is a non-boolean string', async () => {
      const properties = await getErrorProperties({
        approved: 'true',
        feedback: 'Valid feedback',
      });

      expect(properties).toEqual(['approved']);
    });

    it('should fail when feedback is missing', async () => {
      const properties = await getErrorProperties({ approved: true });

      expect(properties).toEqual(['feedback']);
    });

    it('should fail when feedback is not a string', async () => {
      const properties = await getErrorProperties({
        approved: true,
        feedback: 12345,
      });

      expect(properties).toEqual(['feedback']);
    });

    it('should fail when feedback is an empty string', async () => {
      const properties = await getErrorProperties({
        approved: true,
        feedback: '',
      });

      expect(properties).toEqual(['feedback']);
    });

    it('should fail when feedback exceeds 2000 characters', async () => {
      const properties = await getErrorProperties({
        approved: true,
        feedback: 'a'.repeat(2001),
      });

      expect(properties).toEqual(['feedback']);
    });

    it('should report all invalid properties deterministically', async () => {
      const properties = await getErrorProperties({
        approved: 'not-a-boolean',
        feedback: '',
      });

      expect(properties).toEqual(['approved', 'feedback']);
    });

    it('should return deterministic constraint error details for empty feedback', async () => {
      const dto = createDto({ approved: true, feedback: '' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('feedback');
      expect(errors[0].constraints).toBeDefined();
      expect(Object.keys(errors[0].constraints ?? {}).sort()).toEqual([
        'isNotEmpty',
        'minLength',
      ]);
    });

    it('should return deterministic constraint error details for oversized feedback', async () => {
      const dto = createDto({ approved: true, feedback: 'a'.repeat(2001) });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('feedback');
      expect(errors[0].constraints).toBeDefined();
      expect(Object.keys(errors[0].constraints ?? {})).toEqual(['maxLength']);
    });
  });

  describe('edge cases', () => {
    it('should pass with feedback of exactly 1 character', async () => {
      const dto = createDto({ approved: true, feedback: 'a' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.feedback).toBe('a');
    });

    it('should pass with feedback of exactly 2000 characters', async () => {
      const feedback = 'a'.repeat(2000);
      const dto = createDto({ approved: false, feedback });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.feedback).toBe(feedback);
      expect(dto.feedback).toHaveLength(2000);
    });

    it('should fail with feedback of exactly 2001 characters', async () => {
      const dto = createDto({ approved: true, feedback: 'a'.repeat(2001) });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('feedback');
    });

    it('should ignore extra fields not defined on the DTO', async () => {
      const dto = createDto({
        approved: true,
        feedback: 'Valid feedback',
        extraField: 'should be ignored',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.approved).toBe(true);
      expect(dto.feedback).toBe('Valid feedback');
    });

    it('should fail when optional/extra fields are provided but required fields are missing', async () => {
      const properties = await getErrorProperties({
        extraField: 'value',
      });

      expect(properties).toEqual(['approved', 'feedback']);
    });
  });
});