import { validate, validateSync } from 'class-validator';
import {
  isValidUsdcAmount,
  IsUsdcAmount,
  IsFutureDate,
  IsPercentageAtMost,
} from './monetary.validator';

describe('isValidUsdcAmount', () => {
  describe('valid amounts', () => {
    it('returns true for positive numbers with up to 7 decimal places', () => {
      expect(isValidUsdcAmount(1)).toBe(true);
      expect(isValidUsdcAmount(0.1)).toBe(true);
      expect(isValidUsdcAmount(0.1234567)).toBe(true);
      expect(isValidUsdcAmount(123.456789)).toBe(true);
      expect(isValidUsdcAmount(1000000)).toBe(true);
    });

    it('returns true for zero when allowZero is true', () => {
      expect(isValidUsdcAmount(0, true)).toBe(true);
    });

    it('returns true for positive values when allowZero is true', () => {
      expect(isValidUsdcAmount(1.5, true)).toBe(true);
    });

    it('handles safe integer scaling without floating point drift', () => {
      // 0.1 + 0.2 style values that would otherwise produce long decimals
      expect(isValidUsdcAmount(0.3)).toBe(true);
      expect(isValidUsdcAmount(19.99)).toBe(true);
      expect(isValidUsdcAmount(0.0000001)).toBe(true);
      expect(isValidUsdcAmount(999999999.9999999)).toBe(true);
    });
  });

  describe('invalid amounts', () => {
    it('returns false for zero when allowZero is false or omitted', () => {
      expect(isValidUsdcAmount(0)).toBe(false);
      expect(isValidUsdcAmount(0, false)).toBe(false);
    });

    it('returns false for negative values', () => {
      expect(isValidUsdcAmount(-1)).toBe(false);
      expect(isValidUsdcAmount(-0.0000001)).toBe(false);
      expect(isValidUsdcAmount(-100, true)).toBe(false);
    });

    it('returns false for NaN', () => {
      expect(isValidUsdcAmount(NaN)).toBe(false);
      expect(isValidUsdcAmount(NaN, true)).toBe(false);
    });

    it('returns false for Infinity and -Infinity', () => {
      expect(isValidUsdcAmount(Infinity)).toBe(false);
      expect(isValidUsdcAmount(-Infinity)).toBe(false);
      expect(isValidUsdcAmount(Infinity, true)).toBe(false);
    });

    it('returns false for non-number values', () => {
      expect(isValidUsdcAmount('1' as unknown as number)).toBe(false);
      expect(isValidUsdcAmount(null as unknown as number)).toBe(false);
      expect(isValidUsdcAmount(undefined as unknown as number)).toBe(false);
      expect(isValidUsdcAmount({} as unknown as number)).toBe(false);
      expect(isValidUsdcAmount([] as unknown as number)).toBe(false);
      expect(isValidUsdcAmount(true as unknown as number)).toBe(false);
    });

    it('returns false for values with more than 7 decimal places', () => {
      expect(isValidUsdcAmount(0.12345678)).toBe(false);
      expect(isValidUsdcAmount(1.00000001)).toBe(false);
      expect(isValidUsdcAmount(0.00000001)).toBe(false);
    });
  });
});

describe('IsUsdcAmount decorator', () => {
  class TestDto {
    @IsUsdcAmount()
    amount: number;
  }

  class AllowZeroDto {
    @IsUsdcAmount({ allowZero: true })
    amount: number;
  }

  class ConditionalDto {
    @IsUsdcAmount({ condition: (o: ConditionalDto) => o.enabled })
    amount: number;

    enabled: boolean;
  }

  it('passes validation for a valid positive amount', async () => {
    const dto = new TestDto();
    dto.amount = 10.5;

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('fails validation for an invalid amount with the default message', async () => {
    const dto = new TestDto();
    dto.amount = -5;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('amount');
    expect(errors[0].constraints).toBeDefined();
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'amount must be a valid USDC amount',
    );
  });

  it('fails validation for zero by default', async () => {
    const dto = new TestDto();
    dto.amount = 0;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'amount must be a valid USDC amount',
    );
  });

  it('passes validation for zero when allowZero is true', async () => {
    const dto = new AllowZeroDto();
    dto.amount = 0;

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('fails validation for too many decimal places', async () => {
    const dto = new TestDto();
    dto.amount = 0.12345678;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'amount must be a valid USDC amount',
    );
  });

  it('short-circuits validation when condition returns false', async () => {
    const dto = new ConditionalDto();
    dto.enabled = false;
    dto.amount = -100;

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('validates when condition returns true', async () => {
    const dto = new ConditionalDto();
    dto.enabled = true;
    dto.amount = -100;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('amount');
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'amount must be a valid USDC amount',
    );
  });

  it('passes validation when condition returns true and amount is valid', async () => {
    const dto = new ConditionalDto();
    dto.enabled = true;
    dto.amount = 5;

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});

describe('IsFutureDate decorator', () => {
  class TestDto {
    @IsFutureDate()
    date: Date;
  }

  it('passes validation for a future date', async () => {
    const dto = new TestDto();
    dto.date = new Date(Date.now() + 60_000);

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('fails validation for a past date with the default message', async () => {
    const dto = new TestDto();
    dto.date = new Date(Date.now() - 60_000);

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('date');
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'date must be a future date',
    );
  });

  it('fails validation for an invalid date', async () => {
    const dto = new TestDto();
    dto.date = new Date('not-a-date');

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'date must be a future date',
    );
  });

  it('fails validation for a non-date value', async () => {
    const dto = new TestDto();
    dto.date = '2099-01-01' as unknown as Date;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'date must be a future date',
    );
  });
});

describe('IsPercentageAtMost decorator', () => {
  class TestDto {
    @IsPercentageAtMost(100)
    percentage: number;
  }

  it('passes validation for values within the boundary', async () => {
    const dto = new TestDto();
    dto.percentage = 50;

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('passes validation at the exact max boundary', async () => {
    const dto = new TestDto();
    dto.percentage = 100;

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('passes validation at zero', async () => {
    const dto = new TestDto();
    dto.percentage = 0;

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('fails validation above the max boundary with the default message', async () => {
    const dto = new TestDto();
    dto.percentage = 100.01;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('percentage');
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'percentage must be a percentage at most 100',
    );
  });

  it('fails validation for negative percentages', async () => {
    const dto = new TestDto();
    dto.percentage = -1;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'percentage must be a percentage at most 100',
    );
  });

  it('fails validation for non-number values', async () => {
    const dto = new TestDto();
    dto.percentage = '50' as unknown as number;

    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'percentage must be a percentage at most 100',
    );
  });

  it('supports synchronous validation via validateSync', () => {
    const dto = new TestDto();
    dto.percentage = 150;

    const errors = validateSync(dto);
    expect(errors).toHaveLength(1);
    expect(Object.values(errors[0].constraints ?? {})).toContain(
      'percentage must be a percentage at most 100',
    );
  });
});