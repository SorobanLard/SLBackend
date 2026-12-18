import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EnrollBundleDto } from './enroll-bundle.dto';

const validPayload = (): object => ({
  txHash: '0xabc123',
  amountPaid: 79.99,
});

describe('EnrollBundleDto', () => {
  it('should pass validation with valid txHash and amountPaid', async () => {
    const dto = plainToInstance(EnrollBundleDto, validPayload());

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.txHash).toBe('0xabc123');
    expect(dto.amountPaid).toBe(79.99);
  });

  it('should fail validation when txHash is missing', async () => {
    const dto = plainToInstance(EnrollBundleDto, { amountPaid: 79.99 });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'txHash');
    expect(err).toBeDefined();
  });

  it('should fail validation when txHash is an empty string', async () => {
    const dto = plainToInstance(EnrollBundleDto, {
      txHash: '',
      amountPaid: 79.99,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'txHash');
    expect(err).toBeDefined();
    expect(err?.constraints?.isNotEmpty).toBeDefined();
  });

  it('should fail validation when txHash is not a string', async () => {
    const dto = plainToInstance(EnrollBundleDto, {
      txHash: 12345,
      amountPaid: 79.99,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'txHash');
    expect(err).toBeDefined();
    expect(err?.constraints?.isString).toBeDefined();
  });

  it('should fail validation when txHash is null', async () => {
    const dto = plainToInstance(EnrollBundleDto, {
      txHash: null,
      amountPaid: 79.99,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'txHash');
    expect(err).toBeDefined();
  });

  it('should fail validation when amountPaid is missing', async () => {
    const dto = plainToInstance(EnrollBundleDto, { txHash: '0xabc123' });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'amountPaid');
    expect(err).toBeDefined();
  });

  it('should fail validation when amountPaid is below 0', async () => {
    const dto = plainToInstance(EnrollBundleDto, {
      txHash: '0xabc123',
      amountPaid: -0.01,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'amountPaid');
    expect(err).toBeDefined();
    expect(err?.constraints?.min).toBeDefined();
  });

  it('should pass validation when amountPaid is exactly 0 (boundary)', async () => {
    const dto = plainToInstance(EnrollBundleDto, {
      txHash: '0xabc123',
      amountPaid: 0,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when amountPaid is not a number', async () => {
    const dto = plainToInstance(EnrollBundleDto, {
      txHash: '0xabc123',
      amountPaid: 'free',
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'amountPaid');
    expect(err).toBeDefined();
    expect(err?.constraints?.isNumber).toBeDefined();
  });
});
