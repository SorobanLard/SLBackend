import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RejectRefundDto } from './reject-refund.dto';

describe('RejectRefundDto (Issue #546)', () => {
  const createDto = (plain: Record<string, unknown>): RejectRefundDto =>
    plainToInstance(RejectRefundDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts a representative valid payload', async () => {
      const dto = createDto({ reason: 'Duplicate refund request' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.reason).toBe('Duplicate refund request');
    });

    it('accepts a single-character reason', async () => {
      const dto = createDto({ reason: 'x' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.reason).toBe('x');
    });

    it('accepts a reason at the documented maximum length (2000)', async () => {
      const reason = 'a'.repeat(2000);
      const dto = createDto({ reason });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.reason).toBe(reason);
      expect(dto.reason).toHaveLength(2000);
    });

    it('keeps the reason value stable through plainToInstance', async () => {
      const reason = '  Refund window expired  ';
      const dto = createDto({ reason });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.reason).toBe(reason);
    });
  });

  describe('required field: reason', () => {
    it('rejects a missing reason', async () => {
      expect(await getErrorProperties({})).toEqual(['reason']);
    });

    it('rejects an empty string reason', async () => {
      expect(await getErrorProperties({ reason: '' })).toEqual(['reason']);
    });

    it('rejects a null reason', async () => {
      expect(await getErrorProperties({ reason: null })).toEqual(['reason']);
    });

    it('rejects an undefined reason', async () => {
      expect(await getErrorProperties({ reason: undefined })).toEqual([
        'reason',
      ]);
    });
  });

  describe('boundary values', () => {
    it('rejects a reason exceeding the 2000 character maximum', async () => {
      expect(await getErrorProperties({ reason: 'a'.repeat(2001) })).toEqual([
        'reason',
      ]);
    });

    it('reports the documented max-length message', async () => {
      const dto = createDto({ reason: 'a'.repeat(2001) });
      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        maxLength: 'Reason must not exceed 2000 characters',
      });
    });
  });

  describe('malformed values', () => {
    it('rejects a numeric reason', async () => {
      expect(await getErrorProperties({ reason: 123 })).toEqual(['reason']);
    });

    it('rejects a boolean reason', async () => {
      expect(await getErrorProperties({ reason: true })).toEqual(['reason']);
    });

    it('rejects an object reason', async () => {
      expect(await getErrorProperties({ reason: { text: 'nope' } })).toEqual([
        'reason',
      ]);
    });

    it('rejects an array reason', async () => {
      expect(await getErrorProperties({ reason: ['nope'] })).toEqual([
        'reason',
      ]);
    });
  });
});
