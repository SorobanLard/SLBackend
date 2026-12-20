import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DiscountType } from '@prisma/client';
import { UpdateCouponDto } from './update-coupon.dto';

describe('UpdateCouponDto (Issue #528)', () => {
  const updateDto = (plain: Record<string, unknown>): UpdateCouponDto =>
    plainToInstance(UpdateCouponDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = updateDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty payload (all fields optional)', async () => {
      const dto = updateDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts a PERCENTAGE discount update', async () => {
      const dto = updateDto({
        discountType: DiscountType.PERCENTAGE,
        discountValue: 20,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.discountType).toBe(DiscountType.PERCENTAGE);
      expect(dto.discountValue).toBe(20);
    });

    it('accepts a FIXED discount update', async () => {
      const dto = updateDto({
        discountType: DiscountType.FIXED,
        discountValue: 10,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.discountType).toBe(DiscountType.FIXED);
    });

    it('accepts a full payload with all optional fields', async () => {
      const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
      const dto = updateDto({
        discountType: DiscountType.PERCENTAGE,
        discountValue: 15,
        maxRedemptions: 100,
        minOrderAmount: 5,
        expiresAt,
        courseId: 'course-xyz',
        isActive: true,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.maxRedemptions).toBe(100);
      expect(dto.minOrderAmount).toBe(5);
      expect(dto.courseId).toBe('course-xyz');
      expect(dto.isActive).toBe(true);
      expect(dto.expiresAt).toBeInstanceOf(Date);
    });

    it('accepts maxRedemptions of 0 (boundary)', async () => {
      const dto = updateDto({ maxRedemptions: 0 });
      expect(await validate(dto)).toHaveLength(0);
    });

    it('accepts minOrderAmount of 0 (allowZero boundary)', async () => {
      const dto = updateDto({ minOrderAmount: 0 });
      expect(await validate(dto)).toHaveLength(0);
    });

    it('accepts a PERCENTAGE discountValue of exactly 100 (boundary)', async () => {
      const dto = updateDto({
        discountType: DiscountType.PERCENTAGE,
        discountValue: 100,
      });
      expect(await validate(dto)).toHaveLength(0);
    });

    it('accepts isActive set to false', async () => {
      const dto = updateDto({ isActive: false });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBe(false);
    });

    it('transforms expiresAt into a Date instance', async () => {
      const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
      const dto = updateDto({ expiresAt });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.expiresAt).toBeInstanceOf(Date);
    });
  });

  describe('immutable code field', () => {
    it('does not expose a code property on the DTO', () => {
      const dto = updateDto({ code: 'SAVE20' });
      expect(dto.code).toBeUndefined();
    });

    it('ignores a supplied code without producing validation errors', async () => {
      expect(await getErrorProperties({ code: 'SAVE20' })).toHaveLength(0);
    });
  });

  describe('invalid input', () => {
    it('rejects an invalid discountType enum value', async () => {
      expect(
        await getErrorProperties({ discountType: 'INVALID' }),
      ).toContain('discountType');
    });

    it('rejects a non-positive discountValue', async () => {
      expect(await getErrorProperties({ discountValue: 0 })).toContain(
        'discountValue',
      );
      expect(await getErrorProperties({ discountValue: -5 })).toContain(
        'discountValue',
      );
    });

    it('rejects a PERCENTAGE discountValue above 100', async () => {
      expect(
        await getErrorProperties({
          discountType: DiscountType.PERCENTAGE,
          discountValue: 101,
        }),
      ).toContain('discountValue');
    });

    it('rejects a FIXED discountValue with more than 7 decimals', async () => {
      expect(
        await getErrorProperties({
          discountType: DiscountType.FIXED,
          discountValue: 1.12345678,
        }),
      ).toContain('discountValue');
    });

    it('rejects a non-numeric discountValue', async () => {
      expect(await getErrorProperties({ discountValue: 'twenty' })).toContain(
        'discountValue',
      );
    });

    it('rejects a negative maxRedemptions', async () => {
      expect(await getErrorProperties({ maxRedemptions: -1 })).toContain(
        'maxRedemptions',
      );
    });

    it('rejects a non-integer maxRedemptions', async () => {
      expect(await getErrorProperties({ maxRedemptions: 1.5 })).toContain(
        'maxRedemptions',
      );
    });

    it('rejects a negative minOrderAmount', async () => {
      expect(await getErrorProperties({ minOrderAmount: -1 })).toContain(
        'minOrderAmount',
      );
    });

    it('rejects a minOrderAmount with more than 7 decimals', async () => {
      expect(await getErrorProperties({ minOrderAmount: 1.12345678 })).toContain(
        'minOrderAmount',
      );
    });

    it('rejects a past expiresAt', async () => {
      const past = new Date(Date.now() - 86_400_000).toISOString();
      expect(await getErrorProperties({ expiresAt: past })).toContain(
        'expiresAt',
      );
    });

    it('rejects a malformed expiresAt', async () => {
      expect(await getErrorProperties({ expiresAt: 'not-a-date' })).toContain(
        'expiresAt',
      );
    });

    it('rejects a non-string courseId', async () => {
      expect(await getErrorProperties({ courseId: 123 })).toContain('courseId');
    });

    it('rejects a non-boolean isActive', async () => {
      expect(await getErrorProperties({ isActive: 'yes' })).toContain(
        'isActive',
      );
    });
  });
});
