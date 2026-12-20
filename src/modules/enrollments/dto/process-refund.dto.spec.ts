import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ProcessRefundDto } from './process-refund.dto';

const validTxHash = 'a'.repeat(64);

const buildDto = (payload: unknown) => plainToInstance(ProcessRefundDto, payload);

describe('ProcessRefundDto', () => {
  it('accepts a representative valid payload', async () => {
    const dto = buildDto({ txHash: validTxHash });

    expect(dto).toBeInstanceOf(ProcessRefundDto);
    expect(dto.txHash).toBe(validTxHash);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('keeps the txHash value unchanged (no transformation)', async () => {
    const dto = buildDto({ txHash: '  TxHash-With-Mixed-Case  ' });

    expect(dto.txHash).toBe('  TxHash-With-Mixed-Case  ');
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects a missing txHash', async () => {
    const errors = await validate(buildDto({}));

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('txHash');
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
  });

  it('rejects an empty string txHash', async () => {
    const errors = await validate(buildDto({ txHash: '' }));

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
  });

  it('rejects non-string txHash values', async () => {
    for (const txHash of [123, true, null, undefined, {}, []]) {
      const errors = await validate(buildDto({ txHash }));

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('txHash');
      expect(errors[0].constraints).toHaveProperty('isString');
    }
  });

  it('ignores unknown properties', async () => {
    const dto = buildDto({ txHash: validTxHash, extra: 'ignored' });

    expect((dto as unknown as Record<string, unknown>).extra).toBe('ignored');
    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});
