import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DisputeReferenceType } from '@prisma/client';
import { FileDisputeDto } from './file-dispute.dto';

describe('FileDisputeDto', () => {
  const validPayload = {
    referenceType: DisputeReferenceType.ENROLLMENT,
    referenceId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    subject: 'Course content does not match description',
    description:
      'The course advertised 20 hours of video content but only has 5.',
  };

  const validateDto = async (payload: Record<string, unknown>) => {
    const dto = plainToInstance(FileDisputeDto, payload);
    return validate(dto);
  };

  const getConstraintProperties = (
    errors: Awaited<ReturnType<typeof validate>>,
  ): string[] =>
    errors.flatMap((error) => Object.keys(error.constraints ?? {}));

  describe('valid payloads', () => {
    it('passes with a valid enrollment dispute payload', async () => {
      const errors = await validateDto(validPayload);

      expect(errors).toHaveLength(0);
    });

    it('passes with a valid payment dispute payload', async () => {
      const errors = await validateDto({
        ...validPayload,
        referenceType: DisputeReferenceType.PAYMENT,
        referenceId: 'tx-hash-1234567890',
      });

      expect(errors).toHaveLength(0);
    });

    it('passes at the documented boundary lengths', async () => {
      const errors = await validateDto({
        ...validPayload,
        subject: 'a'.repeat(200),
        description: 'b'.repeat(5000),
      });

      expect(errors).toHaveLength(0);
    });

    it('keeps the plain payload values after transformation', async () => {
      const dto = plainToInstance(FileDisputeDto, validPayload);

      expect(dto.referenceType).toBe(DisputeReferenceType.ENROLLMENT);
      expect(dto.referenceId).toBe(validPayload.referenceId);
      expect(dto.subject).toBe(validPayload.subject);
      expect(dto.description).toBe(validPayload.description);
    });
  });

  describe('invalid payloads', () => {
    it('fails when referenceType is missing', async () => {
      const { referenceType, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('referenceType');
      expect(getConstraintProperties(errors)).toContain('isEnum');
    });

    it('fails when referenceType is not a valid enum value', async () => {
      const errors = await validateDto({
        ...validPayload,
        referenceType: 'INVALID_TYPE',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('referenceType');
      expect(getConstraintProperties(errors)).toContain('isEnum');
    });

    it('fails when referenceId is missing', async () => {
      const { referenceId, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('referenceId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when referenceId is not a string', async () => {
      const errors = await validateDto({ ...validPayload, referenceId: 123 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('referenceId');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when referenceId is an empty string', async () => {
      const errors = await validateDto({ ...validPayload, referenceId: '' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('referenceId');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when subject is missing', async () => {
      const { subject, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('subject');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when subject is not a string', async () => {
      const errors = await validateDto({ ...validPayload, subject: 42 });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('subject');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when subject exceeds 200 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        subject: 'a'.repeat(201),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('subject');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });

    it('fails when description is missing', async () => {
      const { description, ...payload } = validPayload;
      const errors = await validateDto(payload);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('isNotEmpty');
    });

    it('fails when description is not a string', async () => {
      const errors = await validateDto({ ...validPayload, description: [] });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('isString');
    });

    it('fails when description exceeds 5000 characters', async () => {
      const errors = await validateDto({
        ...validPayload,
        description: 'b'.repeat(5001),
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('description');
      expect(getConstraintProperties(errors)).toContain('maxLength');
    });
  });
});
