import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PayoutFrequency } from '@prisma/client';
import { CreatePayoutScheduleDto } from './create-payout-schedule.dto';

const VALID_STELLAR_ADDRESS =
  'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

describe('CreatePayoutScheduleDto', () => {
  const validPayload = {
    frequency: PayoutFrequency.MONTHLY,
    minimumThreshold: 10,
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(CreatePayoutScheduleDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] => errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with frequency and minimumThreshold only', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with an optional stellarAddress', async () => {
      const errors = await validateDto({
        ...validPayload,
        stellarAddress: VALID_STELLAR_ADDRESS,
      });

      expect(errors).toHaveLength(0);
    });

    it.each(Object.values(PayoutFrequency))(
      'passes for frequency %s',
      async (frequency) => {
        const errors = await validateDto({ ...validPayload, frequency });

        expect(errors).toHaveLength(0);
      },
    );

    it('passes at the minimumThreshold boundary of 1', async () => {
      const errors = await validateDto({ ...validPayload, minimumThreshold: 1 });

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('fails when frequency is missing', async () => {
      const { frequency, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('frequency');
      expect(getConstraintProperties(errors)).toContain('isEnum');
    });

    it('fails when frequency is not a valid enum value', async () => {
      const errors = await validateDto({ ...validPayload, frequency: 'DAILY' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('frequency');
      expect(getConstraintProperties(errors)).toContain('isEnum');
    });

    it('fails when minimumThreshold is missing', async () => {
      const { minimumThreshold, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('minimumThreshold');
      expect(getConstraintProperties(errors)).toContain('isNumber');
    });

    it('fails when minimumThreshold is not a number', async () => {
      const errors = await validateDto({
        ...validPayload,
        minimumThreshold: '10',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('minimumThreshold');
      expect(getConstraintProperties(errors)).toContain('isNumber');
    });

    it('fails when minimumThreshold is below the minimum of 1', async () => {
      const errors = await validateDto({
        ...validPayload,
        minimumThreshold: 0,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('minimumThreshold');
      expect(getConstraintProperties(errors)).toContain('min');
    });

    it('fails when stellarAddress is not a valid Stellar address', async () => {
      const errors = await validateDto({
        ...validPayload,
        stellarAddress: 'not-a-stellar-address',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('stellarAddress');
      expect(getConstraintProperties(errors)).toContain('isStellarAddress');
    });

    it('fails when stellarAddress is an empty string', async () => {
      const errors = await validateDto({
        ...validPayload,
        stellarAddress: '',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('stellarAddress');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when stellarAddress is not a string', async () => {
      const errors = await validateDto({
        ...validPayload,
        stellarAddress: 12345,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('stellarAddress');
      expect(getConstraintProperties(errors)).toContain('isString');
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable after plainToInstance', () => {
      const dto = plainToInstance(CreatePayoutScheduleDto, {
        frequency: PayoutFrequency.WEEKLY,
        minimumThreshold: 25,
        stellarAddress: VALID_STELLAR_ADDRESS,
      });

      expect(dto).toBeInstanceOf(CreatePayoutScheduleDto);
      expect(dto.frequency).toBe(PayoutFrequency.WEEKLY);
      expect(dto.minimumThreshold).toBe(25);
      expect(dto.stellarAddress).toBe(VALID_STELLAR_ADDRESS);
    });

    it('leaves optional stellarAddress undefined when omitted', () => {
      const dto = plainToInstance(CreatePayoutScheduleDto, validPayload);

      expect(dto.stellarAddress).toBeUndefined();
    });
  });
});
