import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { StartQuizSessionDto, SubmitSessionAnswersDto } from './quiz-sessions.dto';
import { SingleAnswerDto } from './submit-quiz-attempt.dto';

const getConstraintProperties = (
  errors: Awaited<ReturnType<typeof validate>>,
): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

describe('StartQuizSessionDto', () => {
  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(StartQuizSessionDto, payload);
    return validate(dto);
  };

  describe('valid payloads', () => {
    it('passes with no fields (durationMinutes is optional)', async () => {
      const errors = await validateDto({});

      expect(errors).toHaveLength(0);
    });

    it('passes with a durationMinutes inside the allowed range', async () => {
      const errors = await validateDto({ durationMinutes: 30 });

      expect(errors).toHaveLength(0);
    });

    it('passes at the lower boundary of 1', async () => {
      const errors = await validateDto({ durationMinutes: 1 });

      expect(errors).toHaveLength(0);
    });

    it('passes at the upper boundary of 180', async () => {
      const errors = await validateDto({ durationMinutes: 180 });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('fails when durationMinutes is below the minimum', async () => {
      const errors = await validateDto({ durationMinutes: 0 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when durationMinutes is above the maximum', async () => {
      const errors = await validateDto({ durationMinutes: 181 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('max');
    });

    it('fails when durationMinutes is not an integer', async () => {
      const errors = await validateDto({ durationMinutes: 15.5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when durationMinutes is not a number', async () => {
      const errors = await validateDto({ durationMinutes: '30' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('durationMinutes');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });
  });
});

describe('SubmitSessionAnswersDto', () => {
  const validPayload = {
    answers: [{ questionId: 'q-1', answer: [0] }],
    passThreshold: 70,
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(SubmitSessionAnswersDto, payload);
    return validate(dto);
  };

  describe('valid payloads', () => {
    it('passes with answers and passThreshold', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes without the optional passThreshold', async () => {
      const errors = await validateDto({ answers: validPayload.answers });

      expect(errors).toHaveLength(0);
    });

    it('passes with an empty answers array', async () => {
      const errors = await validateDto({ answers: [] });

      expect(errors).toHaveLength(0);
    });

    it('passes at the lower boundary of 0', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 0 });

      expect(errors).toHaveLength(0);
    });

    it('passes at the upper boundary of 100', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 100 });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('fails when answers is missing', async () => {
      const errors = await validateDto({ passThreshold: 70 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('answers');
      expect(getConstraintProperties(errors)).toContain('isArray');
    });

    it('fails when answers is not an array', async () => {
      const errors = await validateDto({ answers: 'nope' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('answers');
      expect(getConstraintProperties(errors)).toContain('isArray');
    });

    it('fails when a nested answer is invalid', async () => {
      const errors = await validateDto({ answers: [{ questionId: '', answer: [0] }] });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('answers');
      expect(errors[0].children?.[0].property).toBe('questionId');
    });

    it('fails when passThreshold is below the minimum', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passThreshold');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when passThreshold is above the maximum', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 101 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passThreshold');
      expect(getConstraintProperties(errors)).toContain('max');
    });

    it('fails when passThreshold is not an integer', async () => {
      const errors = await validateDto({ ...validPayload, passThreshold: 70.5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passThreshold');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });
  });

  describe('transformations', () => {
    it('transforms nested answers into SingleAnswerDto instances', () => {
      const dto = plainToInstance(SubmitSessionAnswersDto, validPayload);

      expect(dto.answers).toHaveLength(1);
      expect(dto.answers[0]).toBeInstanceOf(SingleAnswerDto);
      expect(dto.answers[0].questionId).toBe('q-1');
      expect(dto.answers[0].answer).toEqual([0]);
    });

    it('keeps provided values stable', () => {
      const dto = plainToInstance(SubmitSessionAnswersDto, validPayload);

      expect(dto.passThreshold).toBe(70);
    });
  });
});
