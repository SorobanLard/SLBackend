import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SubmitExamDto } from './submit-exam.dto';

describe('SubmitExamDto (Issue #549)', () => {
  const createDto = (plain: Record<string, unknown>): SubmitExamDto =>
    plainToInstance(SubmitExamDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('valid payloads', () => {
    it('accepts a single-answer payload', async () => {
      const dto = createDto({ answers: { q1: [0] } });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.answers).toEqual({ q1: [0] });
    });

    it('accepts a mixed answer payload (numbers and strings)', async () => {
      const dto = createDto({ answers: { q1: [0], q2: ['True'] } });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.answers).toEqual({ q1: [0], q2: ['True'] });
    });

    it('accepts an empty answers object', async () => {
      const dto = createDto({ answers: {} });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.answers).toEqual({});
    });

    it('accepts nested answer structures', async () => {
      const answers = { q1: { selected: [1, 2], text: 'answer' } };
      const dto = createDto({ answers });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.answers).toEqual(answers);
    });

    it('preserves the answers object without transformation', async () => {
      const answers = { q1: [0], q2: ['True'] };
      const dto = createDto({ answers });

      expect(dto.answers).toBe(answers);
    });
  });

  describe('required field', () => {
    it('rejects a payload missing answers', async () => {
      expect(await getErrorProperties({})).toEqual(['answers']);
    });

    it('rejects an undefined answers value', async () => {
      expect(await getErrorProperties({ answers: undefined })).toEqual([
        'answers',
      ]);
    });

    it('rejects a null answers value', async () => {
      expect(await getErrorProperties({ answers: null })).toEqual(['answers']);
    });
  });

  describe('malformed values', () => {
    it.each([
      ['a string', 'not-an-object'],
      ['a number', 42],
      ['a boolean', true],
      ['an array', [{ q1: [0] }]],
    ])('rejects answers provided as %s', async (_label, value) => {
      expect(await getErrorProperties({ answers: value })).toEqual(['answers']);
    });
  });

  describe('optional fields', () => {
    it('ignores unknown properties when whitelisting is not enabled', async () => {
      const dto = createDto({ answers: { q1: [0] }, extra: 'ignored' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.answers).toEqual({ q1: [0] });
    });
  });
});
