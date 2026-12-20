import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateRefundDto } from './create-refund.dto';

describe('CreateRefundDto', () => {
  const validPayload = {
    enrollmentId: 'enr-123',
    reason: 'Course cancelled by instructor',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreateRefundDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with enrollmentId and reason only', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with an optional requestedAmount', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: 25.5 });

      expect(errors).toHaveLength(0);
    });

    it('passes with the smallest supported USDC amount', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: 0.0000001 });

      expect(errors).toHaveLength(0);
    });

    it('passes with a large amount within the safe USDC range', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: 9007199254.740991 });

      expect(errors).toHaveLength(0);
    });
  });

  describe('required fields', () => {
    it('fails when enrollmentId is missing', async () => {
      const { enrollmentId, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('enrollmentId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when enrollmentId is empty', async () => {
      const errors = await validateDto({ ...validPayload, enrollmentId: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('enrollmentId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when enrollmentId is not a string', async () => {
      const errors = await validateDto({ ...validPayload, enrollmentId: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('enrollmentId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when reason is missing', async () => {
      const { reason, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('reason');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when reason is empty', async () => {
      const errors = await validateDto({ ...validPayload, reason: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('reason');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when reason is not a string', async () => {
      const errors = await validateDto({ ...validPayload, reason: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('reason');
      expect(getConstraintProperties(errors)).toContain('isString');
    });
  });

  describe('requestedAmount boundaries and malformed values', () => {
    it('rejects zero', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: 0 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('requestedAmount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects negative amounts', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: -1 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('requestedAmount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects amounts with more than 7 decimal places', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: 0.00000001 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('requestedAmount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects amounts beyond the safe USDC range', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: 9007199254.740992 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('requestedAmount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects non-numeric amounts', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: '25.5' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('requestedAmount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });

    it('rejects non-finite amounts', async () => {
      const errors = await validateDto({ ...validPayload, requestedAmount: Number.POSITIVE_INFINITY });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('requestedAmount');
      expect(getConstraintProperties(errors)).toContain('isUsdcAmount');
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable on the instance', () => {
      const dto = plainToInstance(CreateRefundDto, {
        ...validPayload,
        requestedAmount: 12.3456789,
      });

      expect(dto).toBeInstanceOf(CreateRefundDto);
      expect(dto.enrollmentId).toBe('enr-123');
      expect(dto.reason).toBe('Course cancelled by instructor');
      expect(dto.requestedAmount).toBe(12.3456789);
    });

    it('leaves requestedAmount undefined when omitted', () => {
      const dto = plainToInstance(CreateRefundDto, validPayload);

      expect(dto.requestedAmount).toBeUndefined();
    });
  });
});
