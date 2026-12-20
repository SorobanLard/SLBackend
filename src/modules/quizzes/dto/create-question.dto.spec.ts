import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QuestionType } from '@prisma/client';
import { CreateQuestionDto } from './create-question.dto';

const validateDto = async (payload: Record<string, any>) => {
  const dto = plainToInstance(CreateQuestionDto, payload);
  const errors = await validate(dto);
  return { dto, errors };
};

const errorProperties = (errors: { property: string }[]) =>
  errors.map((e) => e.property);

describe('CreateQuestionDto', () => {
  describe('valid payloads', () => {
    it('accepts a multiple choice question with options', async () => {
      const { errors } = await validateDto({
        question: 'Which are Stellar primitives?',
        type: QuestionType.MULTIPLE_CHOICE,
        options: ['Option A', 'Option B', 'Option C'],
        correctAnswer: [0, 2],
        explanation: 'Both are correct.',
        points: 5,
        position: 1,
      });

      expect(errors).toHaveLength(0);
    });

    it('accepts a single choice question with options', async () => {
      const { errors } = await validateDto({
        question: 'Pick one',
        type: QuestionType.SINGLE_CHOICE,
        options: ['Option A', 'Option B'],
        correctAnswer: [0],
        position: 2,
      });

      expect(errors).toHaveLength(0);
    });

    it('accepts a true/false question without options', async () => {
      const { errors } = await validateDto({
        question: 'Soroban is a smart contract platform.',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        position: 3,
      });

      expect(errors).toHaveLength(0);
    });

    it('accepts a short answer question without options', async () => {
      const { errors } = await validateDto({
        question: 'Name the native asset code.',
        type: QuestionType.SHORT_ANSWER,
        correctAnswer: ['XLM', 'Stellar Lumens'],
        position: 4,
      });

      expect(errors).toHaveLength(0);
    });

    it('treats explanation and points as optional', async () => {
      const { dto, errors } = await validateDto({
        question: 'Optional fields omitted',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['false'],
        position: 1,
      });

      expect(errors).toHaveLength(0);
      expect(dto.explanation).toBeUndefined();
      expect(dto.points).toBeUndefined();
    });
  });

  describe('required fields', () => {
    it('rejects a missing question', async () => {
      const { errors } = await validateDto({
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('question');
    });

    it('rejects an empty question string', async () => {
      const { errors } = await validateDto({
        question: '',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('question');
    });

    it('rejects a non-string question', async () => {
      const { errors } = await validateDto({
        question: 123,
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('question');
    });

    it('rejects a missing type', async () => {
      const { errors } = await validateDto({
        question: 'Missing type',
        correctAnswer: ['true'],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('type');
    });

    it('rejects an unknown type', async () => {
      const { errors } = await validateDto({
        question: 'Unknown type',
        type: 'ESSAY',
        correctAnswer: ['true'],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('type');
    });

    it('rejects a missing correctAnswer', async () => {
      const { errors } = await validateDto({
        question: 'Missing answer',
        type: QuestionType.TRUE_FALSE,
        position: 1,
      });

      expect(errorProperties(errors)).toContain('correctAnswer');
    });

    it('rejects an empty correctAnswer array', async () => {
      const { errors } = await validateDto({
        question: 'Empty answer',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: [],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('correctAnswer');
    });

    it('rejects a non-array correctAnswer', async () => {
      const { errors } = await validateDto({
        question: 'Non-array answer',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: 'true',
        position: 1,
      });

      expect(errorProperties(errors)).toContain('correctAnswer');
    });

    it('rejects a missing position', async () => {
      const { errors } = await validateDto({
        question: 'Missing position',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
      });

      expect(errorProperties(errors)).toContain('position');
    });
  });

  describe('options validation', () => {
    it('requires options for multiple choice questions', async () => {
      const { errors } = await validateDto({
        question: 'No options',
        type: QuestionType.MULTIPLE_CHOICE,
        correctAnswer: [0],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('options');
    });

    it('requires options for single choice questions', async () => {
      const { errors } = await validateDto({
        question: 'No options',
        type: QuestionType.SINGLE_CHOICE,
        correctAnswer: [0],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('options');
    });

    it('rejects non-string option entries', async () => {
      const { errors } = await validateDto({
        question: 'Bad options',
        type: QuestionType.SINGLE_CHOICE,
        options: ['Option A', 42],
        correctAnswer: [0],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('options');
    });

    it('rejects empty option entries', async () => {
      const { errors } = await validateDto({
        question: 'Empty option',
        type: QuestionType.SINGLE_CHOICE,
        options: ['Option A', ''],
        correctAnswer: [0],
        position: 1,
      });

      expect(errorProperties(errors)).toContain('options');
    });

    it('ignores options for true/false questions', async () => {
      const { errors } = await validateDto({
        question: 'True or false',
        type: QuestionType.TRUE_FALSE,
        options: ['not validated'],
        correctAnswer: ['true'],
        position: 1,
      });

      expect(errors).toHaveLength(0);
    });
  });

  describe('optional field validation', () => {
    it('rejects a non-string explanation', async () => {
      const { errors } = await validateDto({
        question: 'Bad explanation',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        explanation: 99,
        position: 1,
      });

      expect(errorProperties(errors)).toContain('explanation');
    });

    it('rejects a non-integer points value', async () => {
      const { errors } = await validateDto({
        question: 'Bad points',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        points: 1.5,
        position: 1,
      });

      expect(errorProperties(errors)).toContain('points');
    });
  });

  describe('boundary values', () => {
    it('accepts the minimum points value of 1', async () => {
      const { errors } = await validateDto({
        question: 'Minimum points',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        points: 1,
        position: 1,
      });

      expect(errors).toHaveLength(0);
    });

    it('rejects points below the minimum of 1', async () => {
      const { errors } = await validateDto({
        question: 'Zero points',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        points: 0,
        position: 1,
      });

      expect(errorProperties(errors)).toContain('points');
    });

    it('rejects negative points', async () => {
      const { errors } = await validateDto({
        question: 'Negative points',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        points: -3,
        position: 1,
      });

      expect(errorProperties(errors)).toContain('points');
    });

    it('accepts the minimum position value of 1', async () => {
      const { errors } = await validateDto({
        question: 'Minimum position',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        position: 1,
      });

      expect(errors).toHaveLength(0);
    });

    it('rejects position below the minimum of 1', async () => {
      const { errors } = await validateDto({
        question: 'Zero position',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        position: 0,
      });

      expect(errorProperties(errors)).toContain('position');
    });

    it('rejects a non-integer position', async () => {
      const { errors } = await validateDto({
        question: 'Fractional position',
        type: QuestionType.TRUE_FALSE,
        correctAnswer: ['true'],
        position: 2.5,
      });

      expect(errorProperties(errors)).toContain('position');
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable on the instance', async () => {
      const payload = {
        question: 'Stable payload',
        type: QuestionType.MULTIPLE_CHOICE,
        options: ['Option A', 'Option B'],
        correctAnswer: [1],
        explanation: 'Because.',
        points: 2,
        position: 7,
      };

      const { dto, errors } = await validateDto(payload);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(CreateQuestionDto);
      expect(dto.question).toBe(payload.question);
      expect(dto.type).toBe(QuestionType.MULTIPLE_CHOICE);
      expect(dto.options).toEqual(['Option A', 'Option B']);
      expect(dto.correctAnswer).toEqual([1]);
      expect(dto.explanation).toBe('Because.');
      expect(dto.points).toBe(2);
      expect(dto.position).toBe(7);
    });
  });
});
