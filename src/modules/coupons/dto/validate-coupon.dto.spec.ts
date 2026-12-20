import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ValidateCouponDto } from './validate-coupon.dto';

describe('ValidateCouponDto (Issue #529)', () => {
  const createDto = (plain: Record<string, unknown>): ValidateCouponDto =>
    plainToInstance(ValidateCouponDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  const validBase: Record<string, unknown> = {
    code: 'SAVE20',
    courseId: 'COURSE-TAILORING-001',
    originalPrice: 50,
  };

  describe('success path', () => {
    it('accepts a representative valid payload', async () => {
      const dto = createDto(validBase);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('SAVE20');
      expect(dto.courseId).toBe('COURSE-TAILORING-001');
      expect(dto.originalPrice).toBe(50);
    });

    it('accepts a fractional positive originalPrice', async () => {
      const dto = createDto({ ...validBase, originalPrice: 0.5 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.originalPrice).toBe(0.5);
    });

    it('accepts the smallest positive originalPrice boundary', async () => {
      const dto = createDto({ ...validBase, originalPrice: Number.MIN_VALUE });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('keeps provided values stable (no unintended transformation)', async () => {
      const dto = createDto({ ...validBase, code: '  SAVE20  ' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('  SAVE20  ');
    });
  });

  describe('required fields', () => {
    it('rejects a payload missing all required fields', async () => {
      expect(await getErrorProperties({})).toEqual([
        'code',
        'courseId',
        'originalPrice',
      ]);
    });

    it('rejects a missing code', async () => {
      expect(
        await getErrorProperties({ courseId: 'c-1', originalPrice: 50 }),
      ).toEqual(['code']);
    });

    it('rejects a missing courseId', async () => {
      expect(
        await getErrorProperties({ code: 'SAVE20', originalPrice: 50 }),
      ).toEqual(['courseId']);
    });

    it('rejects a missing originalPrice', async () => {
      expect(
        await getErrorProperties({ code: 'SAVE20', courseId: 'c-1' }),
      ).toEqual(['originalPrice']);
    });

    it('rejects empty string code and courseId', async () => {
      expect(
        await getErrorProperties({ ...validBase, code: '', courseId: '' }),
      ).toEqual(['code', 'courseId']);
    });
  });

  describe('malformed values', () => {
    it('rejects non-string code', async () => {
      expect(await getErrorProperties({ ...validBase, code: 123 })).toEqual([
        'code',
      ]);
    });

    it('rejects non-string courseId', async () => {
      expect(
        await getErrorProperties({ ...validBase, courseId: { id: 'c-1' } }),
      ).toEqual(['courseId']);
    });

    it('rejects a string originalPrice', async () => {
      expect(
        await getErrorProperties({ ...validBase, originalPrice: '50' }),
      ).toEqual(['originalPrice']);
    });

    it('rejects a non-numeric originalPrice', async () => {
      expect(
        await getErrorProperties({ ...validBase, originalPrice: NaN }),
      ).toEqual(['originalPrice']);
    });

    it('rejects zero originalPrice (not positive)', async () => {
      expect(
        await getErrorProperties({ ...validBase, originalPrice: 0 }),
      ).toEqual(['originalPrice']);
    });

    it('rejects negative originalPrice', async () => {
      expect(
        await getErrorProperties({ ...validBase, originalPrice: -10 }),
      ).toEqual(['originalPrice']);
    });
  });
});
