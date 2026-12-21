import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateRewardRulesDto } from './update-reward-rules.dto';

describe('UpdateRewardRulesDto (Issue #581)', () => {
  const createDto = (plain: Record<string, unknown>): UpdateRewardRulesDto =>
    plainToInstance(UpdateRewardRulesDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty payload (all fields optional)', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.referrerDiscountPercent).toBeUndefined();
      expect(dto.refereeDiscountPercent).toBeUndefined();
      expect(dto.rewardExpiryDays).toBeUndefined();
      expect(dto.maxRewardsPerReferrer).toBeUndefined();
    });

    it('accepts valid referrerDiscountPercent', async () => {
      const dto = createDto({ referrerDiscountPercent: 10 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.referrerDiscountPercent).toBe(10);
    });

    it('accepts valid refereeDiscountPercent', async () => {
      const dto = createDto({ refereeDiscountPercent: 10 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.refereeDiscountPercent).toBe(10);
    });

    it('accepts valid rewardExpiryDays', async () => {
      const dto = createDto({ rewardExpiryDays: 90 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.rewardExpiryDays).toBe(90);
    });

    it('accepts valid maxRewardsPerReferrer', async () => {
      const dto = createDto({ maxRewardsPerReferrer: 50 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.maxRewardsPerReferrer).toBe(50);
    });

    it('accepts all fields with valid values', async () => {
      const payload = {
        referrerDiscountPercent: 15,
        refereeDiscountPercent: 20,
        rewardExpiryDays: 60,
        maxRewardsPerReferrer: 100,
      };
      const dto = createDto(payload);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.referrerDiscountPercent).toBe(15);
      expect(dto.refereeDiscountPercent).toBe(20);
      expect(dto.rewardExpiryDays).toBe(60);
      expect(dto.maxRewardsPerReferrer).toBe(100);
    });

    it('accepts boundary value: 0 percent for referrerDiscountPercent', async () => {
      const dto = createDto({ referrerDiscountPercent: 0 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.referrerDiscountPercent).toBe(0);
    });

    it('accepts boundary value: 100 percent for referrerDiscountPercent', async () => {
      const dto = createDto({ referrerDiscountPercent: 100 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.referrerDiscountPercent).toBe(100);
    });

    it('accepts boundary value: 0 percent for refereeDiscountPercent', async () => {
      const dto = createDto({ refereeDiscountPercent: 0 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.refereeDiscountPercent).toBe(0);
    });

    it('accepts boundary value: 100 percent for refereeDiscountPercent', async () => {
      const dto = createDto({ refereeDiscountPercent: 100 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.refereeDiscountPercent).toBe(100);
    });

    it('accepts boundary value: 1 for rewardExpiryDays', async () => {
      const dto = createDto({ rewardExpiryDays: 1 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.rewardExpiryDays).toBe(1);
    });

    it('accepts boundary value: 1 for maxRewardsPerReferrer', async () => {
      const dto = createDto({ maxRewardsPerReferrer: 1 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.maxRewardsPerReferrer).toBe(1);
    });

    it('accepts fractional discount percentages', async () => {
      const dto = createDto({
        referrerDiscountPercent: 12.5,
        refereeDiscountPercent: 7.25,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.referrerDiscountPercent).toBe(12.5);
      expect(dto.refereeDiscountPercent).toBe(7.25);
    });
  });

  describe('malformed values', () => {
    it('rejects referrerDiscountPercent below 0', async () => {
      expect(
        await getErrorProperties({ referrerDiscountPercent: -1 }),
      ).toEqual(['referrerDiscountPercent']);
    });

    it('rejects referrerDiscountPercent above 100', async () => {
      expect(
        await getErrorProperties({ referrerDiscountPercent: 101 }),
      ).toEqual(['referrerDiscountPercent']);
    });

    it('rejects refereeDiscountPercent below 0', async () => {
      expect(
        await getErrorProperties({ refereeDiscountPercent: -1 }),
      ).toEqual(['refereeDiscountPercent']);
    });

    it('rejects refereeDiscountPercent above 100', async () => {
      expect(
        await getErrorProperties({ refereeDiscountPercent: 101 }),
      ).toEqual(['refereeDiscountPercent']);
    });

    it('rejects non-numeric referrerDiscountPercent', async () => {
      expect(
        await getErrorProperties({ referrerDiscountPercent: '10' }),
      ).toEqual(['referrerDiscountPercent']);
    });

    it('rejects non-numeric refereeDiscountPercent', async () => {
      expect(
        await getErrorProperties({ refereeDiscountPercent: '10' }),
      ).toEqual(['refereeDiscountPercent']);
    });

    it('rejects rewardExpiryDays of 0 (minimum is 1)', async () => {
      expect(await getErrorProperties({ rewardExpiryDays: 0 })).toEqual([
        'rewardExpiryDays',
      ]);
    });

    it('rejects negative rewardExpiryDays', async () => {
      expect(await getErrorProperties({ rewardExpiryDays: -5 })).toEqual([
        'rewardExpiryDays',
      ]);
    });

    it('rejects fractional rewardExpiryDays (must be integer)', async () => {
      expect(await getErrorProperties({ rewardExpiryDays: 90.5 })).toEqual([
        'rewardExpiryDays',
      ]);
    });

    it('rejects non-numeric rewardExpiryDays', async () => {
      expect(await getErrorProperties({ rewardExpiryDays: '90' })).toEqual([
        'rewardExpiryDays',
      ]);
    });

    it('rejects maxRewardsPerReferrer of 0 (minimum is 1)', async () => {
      expect(await getErrorProperties({ maxRewardsPerReferrer: 0 })).toEqual([
        'maxRewardsPerReferrer',
      ]);
    });

    it('rejects negative maxRewardsPerReferrer', async () => {
      expect(await getErrorProperties({ maxRewardsPerReferrer: -1 })).toEqual([
        'maxRewardsPerReferrer',
      ]);
    });

    it('rejects fractional maxRewardsPerReferrer (must be integer)', async () => {
      expect(
        await getErrorProperties({ maxRewardsPerReferrer: 50.5 }),
      ).toEqual(['maxRewardsPerReferrer']);
    });

    it('rejects non-numeric maxRewardsPerReferrer', async () => {
      expect(
        await getErrorProperties({ maxRewardsPerReferrer: '50' }),
      ).toEqual(['maxRewardsPerReferrer']);
    });

    it('rejects multiple malformed fields', async () => {
      expect(
        await getErrorProperties({
          referrerDiscountPercent: 150,
          refereeDiscountPercent: -10,
          rewardExpiryDays: 0,
          maxRewardsPerReferrer: -5,
        }),
      ).toEqual([
        'maxRewardsPerReferrer',
        'refereeDiscountPercent',
        'referrerDiscountPercent',
        'rewardExpiryDays',
      ]);
    });

    it('rejects NaN values', async () => {
      expect(
        await getErrorProperties({
          referrerDiscountPercent: NaN,
          refereeDiscountPercent: NaN,
        }),
      ).toEqual(['refereeDiscountPercent', 'referrerDiscountPercent']);
    });
  });

  describe('transformations', () => {
    it('keeps valid numeric values stable (no unintended transformation)', async () => {
      const payload = {
        referrerDiscountPercent: 25.75,
        refereeDiscountPercent: 10.25,
        rewardExpiryDays: 45,
        maxRewardsPerReferrer: 75,
      };
      const dto = createDto(payload);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.referrerDiscountPercent).toBe(25.75);
      expect(dto.refereeDiscountPercent).toBe(10.25);
      expect(dto.rewardExpiryDays).toBe(45);
      expect(dto.maxRewardsPerReferrer).toBe(75);
    });
  });
});
