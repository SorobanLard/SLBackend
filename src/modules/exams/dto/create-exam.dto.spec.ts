import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateExamDto, QuestionDto } from './create-exam.dto';

describe('CreateExamDto', () => {
  const validQuestion = {
    id: 'q-1',
    question: 'What is 2 + 2?',
    options: ['3', '4', '5'],
    correctAnswer: [1],
    points: 5,
  };

  const validPayload = {
    courseId: 'course-123',
    title: 'Final Exam',
    description: 'Covers all chapters',
    passingScore: 70,
    cooldownHours: 24,
    questions: [validQuestion],
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateExamDto, payload);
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

    it('passes with only required fields', async () => {
      const { description, passingScore, cooldownHours, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(0);
    });

    it('accepts string entries in correctAnswer', async () => {
      const errors = await validateDto({
        ...validPayload,
        questions: [{ ...validQuestion, correctAnswer: ['true'] }],
      });

      expect(errors).toHaveLength(0);
    });

    it('accepts boundary values for passingScore and cooldownHours', async () => {
      const errors = await validateDto({
        ...validPayload,
        passingScore: 1,
        cooldownHours: 0,
      });

      expect(errors).toHaveLength(0);

      const maxErrors = await validateDto({
        ...validPayload,
        passingScore: 100,
      });

      expect(maxErrors).toHaveLength(0);
    });

    it('transforms nested questions into QuestionDto instances', async () => {
      const dto = plainToInstance(CreateExamDto, validPayload);

      expect(dto.questions[0]).toBeInstanceOf(QuestionDto);
      expect(dto.questions[0].id).toBe('q-1');
      expect(dto.questions[0].points).toBe(5);
    });
  });

  describe('invalid payloads', () => {
    it('fails when courseId is missing', async () => {
      const { courseId, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('courseId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when title is not a string', async () => {
      const errors = await validateDto({ ...validPayload, title: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when description is not a string', async () => {
      const errors = await validateDto({ ...validPayload, description: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when passingScore is below the minimum', async () => {
      const errors = await validateDto({ ...validPayload, passingScore: 0 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passingScore');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when passingScore is above the maximum', async () => {
      const errors = await validateDto({ ...validPayload, passingScore: 101 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passingScore');
      expect(getConstraintProperties(errors)).toContain('max');
    });

    it('fails when passingScore is not an integer', async () => {
      const errors = await validateDto({ ...validPayload, passingScore: 70.5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('passingScore');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when cooldownHours is negative', async () => {
      const errors = await validateDto({ ...validPayload, cooldownHours: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('cooldownHours');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when cooldownHours is not an integer', async () => {
      const errors = await validateDto({ ...validPayload, cooldownHours: 1.5 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('cooldownHours');
      expect(getConstraintProperties(errors)).toContain('isInt');
    });

    it('fails when questions is missing', async () => {
      const { questions, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('questions');
      expect(getConstraintProperties(errors)).toContain('isArray');
    });

    it('fails when questions is not an array', async () => {
      const errors = await validateDto({ ...validPayload, questions: 'not-an-array' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('questions');
      expect(getConstraintProperties(errors)).toContain('isArray');
    });

    it('fails when a nested question is invalid', async () => {
      const errors = await validateDto({
        ...validPayload,
        questions: [{ ...validQuestion, points: 0 }],
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('questions');
      const nested = errors[0].children?.[0];
      expect(nested?.property).toBe('points');
      expect(Object.keys(nested?.constraints ?? {})).toContain('min');
    });

    it('fails when a nested question has a non-string id', async () => {
      const errors = await validateDto({
        ...validPayload,
        questions: [{ ...validQuestion, id: 7 }],
      });

      expect(errors).toHaveLength(1);
      const nested = errors[0].children?.[0];
      expect(nested?.property).toBe('id');
      expect(Object.keys(nested?.constraints ?? {})).toContain('isString');
    });

    it('fails when a nested question options is not an array', async () => {
      const errors = await validateDto({
        ...validPayload,
        questions: [{ ...validQuestion, options: 'a,b,c' }],
      });

      expect(errors).toHaveLength(1);
      const nested = errors[0].children?.[0];
      expect(nested?.property).toBe('options');
      expect(Object.keys(nested?.constraints ?? {})).toContain('isArray');
    });
  });
});
