import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SingleAnswerDto, SubmitQuizAttemptDto } from './submit-quiz-attempt.dto';

const validateDto = async (payload: unknown) => {
  const dto = plainToInstance(SubmitQuizAttemptDto, payload);
  return validate(dto);
};

const constraintProperties = (
  errors: { property: string; constraints?: Record<string, string> }[],
): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

const collectNestedConstraints = (
  errors: {
    property: string;
    constraints?: Record<string, string>;
    children?: any[];
  }[],
): { property: string; constraints: string[] }[] => {
  const result: { property: string; constraints: string[] }[] = [];
  for (const error of errors) {
    if (error.constraints) {
      result.push({
        property: error.property,
        constraints: Object.keys(error.constraints),
      });
    }
    if (error.children && error.children.length > 0) {
      result.push(...collectNestedConstraints(error.children));
    }
  }
  return result;
};

describe('SubmitQuizAttemptDto', () => {
  const validPayload = {
    answers: [{ questionId: 'question-1', answer: [0] }],
  };

  describe('valid payloads', () => {
    it('passes with a single choice answer', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with multiple answers of mixed answer shapes', async () => {
      const errors = await validateDto({
        answers: [
          { questionId: 'q-1', answer: [0, 2] },
          { questionId: 'q-2', answer: ['true'] },
          { questionId: 'q-3', answer: ['short answer text'] },
        ],
      });

      expect(errors).toHaveLength(0);
    });

    it('passes with an empty answers array', async () => {
      const errors = await validateDto({ answers: [] });

      expect(errors).toHaveLength(0);
    });

    it('passes with an optional passThreshold within range', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 85 });

      expect(errors).toHaveLength(0);
    });

    it('passes with passThreshold at the lower boundary of 0', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 0 });

      expect(errors).toHaveLength(0);
    });

    it('passes with passThreshold at the upper boundary of 100', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 100 });

      expect(errors).toHaveLength(0);
    });
  });

  describe('transformations', () => {
    it('transforms nested answers into SingleAnswerDto instances', async () => {
      const dto = plainToInstance(SubmitQuizAttemptDto, validPayload);

      expect(dto).toBeInstanceOf(SubmitQuizAttemptDto);
      expect(dto.answers).toHaveLength(1);
      expect(dto.answers[0]).toBeInstanceOf(SingleAnswerDto);
      expect(dto.answers[0].questionId).toBe('question-1');
      expect(dto.answers[0].answer).toEqual([0]);
    });

    it('keeps passThreshold undefined when omitted', async () => {
      const dto = plainToInstance(SubmitQuizAttemptDto, validPayload);

      expect(dto.passThreshold).toBeUndefined();
    });
  });

  describe('invalid payloads', () => {
    it('fails when answers is missing', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('answers');
      expect(constraintProperties(errors)).toContain('isArray');
    });

    it('fails when answers is not an array', async () => {
      const errors = await validateDto({ answers: 'not-an-array' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('answers');
      expect(constraintProperties(errors)).toContain('isArray');
    });

    it('fails when a nested answer is missing questionId', async () => {
      const errors = await validateDto({ answers: [{ answer: [0] }] });

      const nested = collectNestedConstraints(errors);
      expect(nested).toContainEqual({
        property: 'questionId',
        constraints: expect.arrayContaining(['isString', 'isNotEmpty']),
      });
    });

    it('fails when a nested questionId is empty', async () => {
      const errors = await validateDto({
        answers: [{ questionId: '', answer: [0] }],
      });

      const nested = collectNestedConstraints(errors);
      expect(nested).toContainEqual({
        property: 'questionId',
        constraints: expect.arrayContaining(['isNotEmpty']),
      });
    });

    it('fails when a nested questionId is not a string', async () => {
      const errors = await validateDto({
        answers: [{ questionId: 42, answer: [0] }],
      });

      const nested = collectNestedConstraints(errors);
      expect(nested).toContainEqual({
        property: 'questionId',
        constraints: expect.arrayContaining(['isString']),
      });
    });

    it('fails when a nested answer is not an array', async () => {
      const errors = await validateDto({
        answers: [{ questionId: 'question-1', answer: 'true' }],
      });

      const nested = collectNestedConstraints(errors);
      expect(nested).toContainEqual({
        property: 'answer',
        constraints: expect.arrayContaining(['isArray']),
      });
    });

    it('fails when passThreshold is below the lower boundary', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passThreshold');
      expect(constraintProperties(errors)).toContain('min');
    });

    it('fails when passThreshold is above the upper boundary', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 101 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passThreshold');
      expect(constraintProperties(errors)).toContain('max');
    });

    it('fails when passThreshold is not a number', async () => {
      const errors = await validateDto({
        ...validPayload,
        passThreshold: '70',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passThreshold');
      expect(constraintProperties(errors)).toContain('isNumber');
    });
  });
});
