import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpsertTaxRateDto } from './upsert-tax-rate.dto';

describe('UpsertTaxRateDto', () => {
  it('should pass validation with a valid ratePercent', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: 7.5 });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.ratePercent).toBe(7.5);
  });

  it('should pass validation with all optional fields provided', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, {
      ratePercent: 20,
      description: 'Nigeria VAT',
      isActive: true,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.description).toBe('Nigeria VAT');
    expect(dto.isActive).toBe(true);
  });

  it('should pass validation when optional fields are omitted', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: 10 });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.description).toBeUndefined();
    expect(dto.isActive).toBeUndefined();
  });

  it('should fail validation when ratePercent is missing', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, {});

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'ratePercent');
    expect(err).toBeDefined();
  });

  it('should fail validation when ratePercent is a string', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: 'ten' });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'ratePercent');
    expect(err).toBeDefined();
    expect(err?.constraints?.isNumber).toBeDefined();
  });

  it('should fail validation when ratePercent is below 0 (boundary)', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: -0.01 });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'ratePercent');
    expect(err).toBeDefined();
    expect(err?.constraints?.min).toBeDefined();
  });

  it('should pass validation when ratePercent is exactly 0 (boundary)', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: 0 });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should pass validation when ratePercent is exactly 100 (boundary)', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: 100 });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when ratePercent exceeds 100 (boundary)', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: 100.01 });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'ratePercent');
    expect(err).toBeDefined();
    expect(err?.constraints?.max).toBeDefined();
  });

  it('should fail validation when ratePercent has more than 2 decimal places', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, { ratePercent: 7.555 });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'ratePercent');
    expect(err).toBeDefined();
    expect(err?.constraints?.isNumber).toBeDefined();
  });

  it('should fail validation when description is not a string', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, {
      ratePercent: 10,
      description: 123,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'description');
    expect(err).toBeDefined();
    expect(err?.constraints?.isString).toBeDefined();
  });

  it('should fail validation when isActive is not a boolean', async () => {
    const dto = plainToInstance(UpsertTaxRateDto, {
      ratePercent: 10,
      isActive: 'yes',
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'isActive');
    expect(err).toBeDefined();
    expect(err?.constraints?.isBoolean).toBeDefined();
  });
});
