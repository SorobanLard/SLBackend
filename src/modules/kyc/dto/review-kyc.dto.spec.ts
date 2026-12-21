import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { KycStatus } from '@prisma/client';
import { ReviewKycDto } from './review-kyc.dto';

describe('ReviewKycDto', () => {
  const createDto = (payload: Record<string, unknown>): ReviewKycDto =>
    plainToInstance(ReviewKycDto, payload);

  const getErrorProperties = async (
    payload: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(payload);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  describe('success path', () => {
    it('should validate with a valid status and admin notes', async () => {
      const dto = createDto({
        status: KycStatus.REJECTED,
        adminNotes: 'Document is blurry. Please resubmit a clearer scan.',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(ReviewKycDto);
      expect(dto.status).toBe(KycStatus.REJECTED);
      expect(dto.adminNotes).toBe(
        'Document is blurry. Please resubmit a clearer scan.',
      );
    });

    it('should validate with a valid status and no admin notes', async () => {
      const dto = createDto({ status: KycStatus.APPROVED });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(ReviewKycDto);
      expect(dto.status).toBe(KycStatus.APPROVED);
      expect(dto.adminNotes).toBeUndefined();
    });

    it.each(Object.values(KycStatus))(
      'should accept the documented status %s',
      async (status) => {
        const dto = createDto({ status });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      },
    );

    it('should accept an empty admin notes string', async () => {
      const dto = createDto({ status: KycStatus.UNDER_REVIEW, adminNotes: '' });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.adminNotes).toBe('');
    });
  });

  describe('invalid input', () => {
    it('should fail when status is missing', async () => {
      const properties = await getErrorProperties({ adminNotes: 'Valid notes' });

      expect(properties).toEqual(['status']);
    });

    it('should fail when status is not a known KycStatus value', async () => {
      const properties = await getErrorProperties({ status: 'UNKNOWN' });

      expect(properties).toEqual(['status']);
    });

    it('should fail when status is lowercase', async () => {
      const properties = await getErrorProperties({ status: 'approved' });

      expect(properties).toEqual(['status']);
    });

    it('should fail when status is not a string', async () => {
      const properties = await getErrorProperties({ status: 123 });

      expect(properties).toEqual(['status']);
    });

    it('should fail when adminNotes is not a string', async () => {
      const properties = await getErrorProperties({
        status: KycStatus.APPROVED,
        adminNotes: 42,
      });

      expect(properties).toEqual(['adminNotes']);
    });

    it('should fail when adminNotes is an object', async () => {
      const properties = await getErrorProperties({
        status: KycStatus.APPROVED,
        adminNotes: { note: 'nope' },
      });

      expect(properties).toEqual(['adminNotes']);
    });
  });
});
