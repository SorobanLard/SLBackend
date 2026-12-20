import { Keypair } from '@stellar/stellar-sdk';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PayoutFrequency } from '@prisma/client';
import { UpdatePayoutScheduleDto } from './update-payout-schedule.dto';

describe('UpdatePayoutScheduleDto (Issue #574)', () => {
  const validAddress = Keypair.random().publicKey();

  const createDto = (plain: Record<string, unknown>): UpdatePayoutScheduleDto =>
    plainToInstance(UpdatePayoutScheduleDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty payload since all fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.frequency).toBeUndefined();
      expect(dto.minimumThreshold).toBeUndefined();
      expect(dto.stellarAddress).toBeUndefined();
      expect(dto.isActive).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        frequency: PayoutFrequency.WEEKLY,
        minimumThreshold: 25,
        stellarAddress: validAddress,
        isActive: true,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.frequency).toBe(PayoutFrequency.WEEKLY);
      expect(dto.minimumThreshold).toBe(25);
      expect(dto.stellarAddress).toBe(validAddress);
      expect(dto.isActive).toBe(true);
    });

    it.each(Object.values(PayoutFrequency))(
      'accepts frequency %s',
      async (frequency) => {
        expect(await getErrorProperties({ frequency })).toEqual([]);
      },
    );

    it('accepts the documented minimum threshold boundary of 1', async () => {
      const dto = createDto({ minimumThreshold: 1 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.minimumThreshold).toBe(1);
    });

    it('accepts isActive false', async () => {
      const dto = createDto({ isActive: false });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBe(false);
    });

    it('accepts a payload with only stellarAddress', async () => {
      expect(await getErrorProperties({ stellarAddress: validAddress })).toEqual(
        [],
      );
    });
  });

  describe('validation failures', () => {
    it('rejects an unknown frequency', async () => {
      expect(await getErrorProperties({ frequency: 'DAILY' })).toEqual([
        'frequency',
      ]);
    });

    it('rejects a non-numeric minimumThreshold', async () => {
      expect(await getErrorProperties({ minimumThreshold: 'ten' })).toEqual([
        'minimumThreshold',
      ]);
    });

    it('rejects a minimumThreshold below the minimum of 1', async () => {
      expect(await getErrorProperties({ minimumThreshold: 0 })).toEqual([
        'minimumThreshold',
      ]);
      expect(await getErrorProperties({ minimumThreshold: -5 })).toEqual([
        'minimumThreshold',
      ]);
    });

    it('rejects a non-boolean isActive', async () => {
      expect(await getErrorProperties({ isActive: 'yes' })).toEqual(['isActive']);
      expect(await getErrorProperties({ isActive: 1 })).toEqual(['isActive']);
    });

    it('rejects a malformed stellarAddress', async () => {
      expect(
        await getErrorProperties({ stellarAddress: validAddress.slice(0, 40) }),
      ).toEqual(['stellarAddress']);
      expect(await getErrorProperties({ stellarAddress: '' })).toEqual([
        'stellarAddress',
      ]);
    });

    it('reports every invalid field at once', async () => {
      expect(
        await getErrorProperties({
          frequency: 'DAILY',
          minimumThreshold: 0,
          stellarAddress: 'not-an-address',
          isActive: 'yes',
        }),
      ).toEqual([
        'frequency',
        'isActive',
        'minimumThreshold',
        'stellarAddress',
      ]);
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable on the instance', async () => {
      const dto = createDto({
        frequency: PayoutFrequency.BIWEEKLY,
        minimumThreshold: 100,
        stellarAddress: validAddress,
        isActive: false,
      });

      expect(dto).toBeInstanceOf(UpdatePayoutScheduleDto);
      expect(dto.frequency).toBe(PayoutFrequency.BIWEEKLY);
      expect(dto.minimumThreshold).toBe(100);
      expect(dto.stellarAddress).toBe(validAddress);
      expect(dto.isActive).toBe(false);
    });

    it('does not add undefined keys for omitted optional fields', async () => {
      const dto = createDto({ isActive: true });

      expect(dto.isActive).toBe(true);
      expect(dto.frequency).toBeUndefined();
      expect(dto.minimumThreshold).toBeUndefined();
      expect(dto.stellarAddress).toBeUndefined();
    });
  });
});
