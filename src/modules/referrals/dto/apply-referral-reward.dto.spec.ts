import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ApplyReferralRewardDto } from './apply-referral-reward.dto';

describe('ApplyReferralRewardDto (Issue #580)', () => {
  const createDto = (plain: Record<string, unknown>): ApplyReferralRewardDto =>
    plainToInstance(ApplyReferralRewardDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  const validBase: Record<string, unknown> = {
    courseId: 'course-uuid',
    originalPrice: 50,
  };

  describe('success path', () => {
    it('accepts a representative valid payload without rewardId', async () => {
      const dto = createDto(validBase);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('course-uuid');
      expect(dto.originalPrice).toBe(50);
      expect(dto.rewardId).toBeUndefined();
    });

    it('accepts a valid payload with rewardId', async () => {
      const dto = createDto({ ...validBase, rewardId: 'reward-123' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('course-uuid');
      expect(dto.originalPrice).toBe(50);
      expect(dto.rewardId).toBe('reward-123');
    });

    it('accepts a fractional positive originalPrice', async () => {
      const dto = createDto({ ...validBase, originalPrice: 0.01 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.originalPrice).toBe(0.01);
    });

    it('accepts the smallest positive originalPrice boundary', async () => {
      const dto = createDto({ ...validBase, originalPrice: Number.MIN_VALUE });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('keeps provided values stable (no unintended transformation)', async () => {
      const dto = createDto({ ...validBase, courseId: '  course-uuid  ' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.courseId).toBe('  course-uuid  ');
    });
  });

  describe('required fields', () => {
    it('rejects a payload missing all required fields', async () => {
      expect(await getErrorProperties({})).toEqual([
        'courseId',
        'originalPrice',
      ]);
    });

    it('rejects a missing courseId', async () => {
      expect(await getErrorProperties({ originalPrice: 50 })).toEqual([
        'courseId',
      ]);
    });

    it('rejects a missing originalPrice', async () => {
      expect(await getErrorProperties({ courseId: 'course-uuid' })).toEqual([
        'originalPrice',
      ]);
    });

    it('rejects empty string courseId', async () => {
      expect(
        await getErrorProperties({ ...validBase, courseId: '' }),
      ).toEqual(['courseId']);
    });

    it('accepts missing rewardId (optional field)', async () => {
      const dto = createDto(validBase);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });
  });

  describe('malformed values', () => {
    it('rejects non-string courseId', async () => {
      expect(
        await getErrorProperties({ ...validBase, courseId: 123 }),
      ).toEqual(['courseId']);
    });

    it('rejects object courseId', async () => {
      expect(
        await getErrorProperties({ ...validBase, courseId: { id: 'course-1' } }),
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

    it('rejects negative fractional originalPrice', async () => {
      expect(
        await getErrorProperties({ ...validBase, originalPrice: -0.01 }),
      ).toEqual(['originalPrice']);
    });

    it('rejects non-string rewardId', async () => {
      expect(
        await getErrorProperties({ ...validBase, rewardId: 456 }),
      ).toEqual(['rewardId']);
    });

    it('accepts empty string rewardId when IsOptional allows it', async () => {
      const dto = createDto({ ...validBase, rewardId: '' });
      const errors = await validate(dto);

      // IsOptional only skips validation when undefined/null, empty string still validates
      expect(errors).toHaveLength(0);
    });
  });
});
