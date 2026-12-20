import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { KycDocumentType } from '@prisma/client';
import { SubmitKycDto } from './submit-kyc.dto';

describe('SubmitKycDto', () => {
  const createDto = (payload: Record<string, unknown>): SubmitKycDto =>
    plainToInstance(SubmitKycDto, payload);

  const getErrorProperties = async (
    payload: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(payload);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  describe('success path', () => {
    it('should validate with a required documentType only', async () => {
      const dto = createDto({ documentType: KycDocumentType.NATIONAL_ID });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(SubmitKycDto);
      expect(dto.documentType).toBe(KycDocumentType.NATIONAL_ID);
      expect(dto.notes).toBeUndefined();
    });

    it('should validate with documentType and optional notes', async () => {
      const dto = createDto({
        documentType: KycDocumentType.PASSPORT,
        notes: 'Passport expires in 2030',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.documentType).toBe(KycDocumentType.PASSPORT);
      expect(dto.notes).toBe('Passport expires in 2030');
    });

    it.each(Object.values(KycDocumentType))(
      'should accept documentType %s',
      async (documentType) => {
        const dto = createDto({ documentType });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.documentType).toBe(documentType);
      },
    );

    it('should accept an empty notes string', async () => {
      const dto = createDto({
        documentType: KycDocumentType.OTHER,
        notes: '',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.notes).toBe('');
    });
  });

  describe('invalid input', () => {
    it('should fail when documentType is missing', async () => {
      const properties = await getErrorProperties({ notes: 'Some notes' });

      expect(properties).toEqual(['documentType']);
    });

    it('should fail when documentType is not a valid enum value', async () => {
      const properties = await getErrorProperties({
        documentType: 'INVALID_DOCUMENT',
      });

      expect(properties).toEqual(['documentType']);
    });

    it('should fail when documentType is a number', async () => {
      const properties = await getErrorProperties({ documentType: 1 });

      expect(properties).toEqual(['documentType']);
    });

    it('should fail when notes is not a string', async () => {
      const properties = await getErrorProperties({
        documentType: KycDocumentType.NATIONAL_ID,
        notes: 12345,
      });

      expect(properties).toEqual(['notes']);
    });

    it('should fail when notes is an object', async () => {
      const properties = await getErrorProperties({
        documentType: KycDocumentType.NATIONAL_ID,
        notes: { text: 'notes' },
      });

      expect(properties).toEqual(['notes']);
    });
  });
});
