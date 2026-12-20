import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePayoutDto } from './create-payout.dto';

describe('CreatePayoutDto', () => {
  const validPayload = {
    instructorId: 'instructor-123',
    amount: 100.5,
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreatePayoutDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with only the required fields', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with all optional fields provided', async () => {
      const errors = await validateDto({
        ...validPayload,
        currency: 'USDC',
        periodStart: '2026-01-01T00:00:00.000Z',
        periodEnd: '2026-01-31T23:59:59.000Z',
        idempotencyKey: 'payout-2026-01',
      });

      expect(errors).toHaveLength(0);
    });

    it('keeps the plain payload values after transformation', async () => {
      const payload = {
        ...validPayload,
        currency: 'USDC',
        idempotencyKey: 'payout-2026-01',
      };
      const dto = plainToInstance(CreatePayoutDto, payload);

      expect(dto).toBeInstanceOf(CreatePayoutDto);
      expect(dto.instructorId).toBe('instructor-123');
      expect(dto.amount).toBe(100.5);
      expect(dto.currency).toBe('USDC');
      expect(dto.idempotencyKey).toBe('payout-2026-01');
    });
  });

  describe('required fields', () => {
    it('fails when instructorId is missing', async () => {
      const { instructorId, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('instructorId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when instructorId is not a string', async () => {
      const errors = await validateDto({ ...validPayload, instructorId: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('instructorId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when amount is missing', async () => {
      const { amount, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('amount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });
  });

  describe('amount boundaries', () => {
    it('accepts the smallest positive USDC amount', async () => {
      const errors = await validateDto({ ...validPayload, amount: 0.0000001 });

      expect(errors).toHaveLength(0);
    });

    it('accepts an amount with exactly 7 decimal places', async () => {
      const errors = await validateDto({ ...validPayload, amount: 0.1234567 });

      expect(errors).toHaveLength(0);
    });

    it('rejects zero', async () => {
      const errors = await validateDto({ ...validPayload, amount: 0 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('amount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects negative amounts', async () => {
      const errors = await validateDto({ ...validPayload, amount: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('amount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects amounts with more than 7 decimal places', async () => {
      const errors = await validateDto({ ...validPayload, amount: 0.12345678 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('amount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects non-finite amounts', async () => {
      const errors = await validateDto({ ...validPayload, amount: Infinity });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('amount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects non-numeric amounts', async () => {
      const errors = await validateDto({ ...validPayload, amount: '100' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('amount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });
  });

  describe('optional fields', () => {
    it('fails when currency is not a string', async () => {
      const errors = await validateDto({ ...validPayload, currency: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('currency');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when periodStart is not an ISO date string', async () => {
      const errors = await validateDto({
        ...validPayload,
        periodStart: 'not-a-date',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('periodStart');
      expect(getConstraintProperties(errors)).toContain('isDateString');
    });

    it('fails when periodEnd is not an ISO date string', async () => {
      const errors = await validateDto({
        ...validPayload,
        periodEnd: 'not-a-date',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('periodEnd');
      expect(getConstraintProperties(errors)).toContain('isDateString');
    });

    it('fails when idempotencyKey is not a string', async () => {
      const errors = await validateDto({ ...validPayload, idempotencyKey: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('idempotencyKey');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('accepts an idempotencyKey of exactly 255 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        idempotencyKey: 'a'.repeat(255),
      });

      expect(errors).toHaveLength(0);
    });

    it('rejects an idempotencyKey longer than 255 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        idempotencyKey: 'a'.repeat(256),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('idempotencyKey');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });
  });
});
