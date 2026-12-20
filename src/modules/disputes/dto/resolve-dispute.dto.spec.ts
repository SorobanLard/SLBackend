import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DisputeStatus } from '@prisma/client';
import { ResolveDisputeDto } from './resolve-dispute.dto';

describe('ResolveDisputeDto', () => {
  const createDto = (payload: Record<string, unknown>): ResolveDisputeDto =>
    plainToInstance(ResolveDisputeDto, payload);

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
        status: DisputeStatus.RESOLVED,
        adminNotes: 'We reviewed the enrollment and confirmed a partial refund was issued.',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(ResolveDisputeDto);
      expect(dto.status).toBe(DisputeStatus.RESOLVED);
      expect(dto.adminNotes).toBe(
        'We reviewed the enrollment and confirmed a partial refund was issued.',
      );
    });

    it('should accept every documented DisputeStatus value', async () => {
      for (const status of Object.values(DisputeStatus)) {
        const dto = createDto({ status, adminNotes: 'Valid notes' });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.status).toBe(status);
      }
    });

    it('should accept admin notes at the 3000 character boundary', async () => {
      const adminNotes = 'a'.repeat(3000);
      const dto = createDto({ status: DisputeStatus.REJECTED, adminNotes });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.adminNotes).toHaveLength(3000);
    });
  });

  describe('invalid input', () => {
    it('should fail when status is missing', async () => {
      const properties = await getErrorProperties({ adminNotes: 'Valid notes' });

      expect(properties).toEqual(['status']);
    });

    it('should fail when status is not a valid DisputeStatus', async () => {
      const properties = await getErrorProperties({
        status: 'NOT_A_STATUS',
        adminNotes: 'Valid notes',
      });

      expect(properties).toEqual(['status']);
    });

    it('should fail when adminNotes is missing', async () => {
      const properties = await getErrorProperties({ status: DisputeStatus.CLOSED });

      expect(properties).toEqual(['adminNotes']);
    });

    it('should fail when adminNotes is empty', async () => {
      const properties = await getErrorProperties({
        status: DisputeStatus.CLOSED,
        adminNotes: '',
      });

      expect(properties).toEqual(['adminNotes']);
    });

    it('should fail when adminNotes is not a string', async () => {
      const properties = await getErrorProperties({
        status: DisputeStatus.CLOSED,
        adminNotes: 12345,
      });

      expect(properties).toEqual(['adminNotes']);
    });

    it('should fail when adminNotes exceeds 3000 characters', async () => {
      const properties = await getErrorProperties({
        status: DisputeStatus.CLOSED,
        adminNotes: 'a'.repeat(3001),
      });

      expect(properties).toEqual(['adminNotes']);
    });
  });
});
