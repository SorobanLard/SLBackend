import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SendOtpDto } from './send-otp.dto';

const E164_MESSAGE = 'Phone number must be in E.164 format (e.g., +254712345678)';

const getConstraints = async (payload: Record<string, unknown>) => {
  const dto = plainToInstance(SendOtpDto, payload);
  const errors = await validate(dto);
  const constraints: Record<string, string[]> = {};

  for (const error of errors) {
    constraints[error.property] = Object.keys(error.constraints ?? {});
  }

  return { dto, errors, constraints };
};

describe('SendOtpDto', () => {
  describe('success path', () => {
    it('should validate a valid E.164 phone number and 2-char country code', async () => {
      const { errors } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'KE',
      });

      expect(errors).toHaveLength(0);
    });

    it('should validate a valid E.164 phone number and 3-char country code', async () => {
      const { errors } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'KEN',
      });

      expect(errors).toHaveLength(0);
    });

    it('should preserve the payload values on the transformed instance', async () => {
      const { dto, errors } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'KE',
      });

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(SendOtpDto);
      expect(dto.phoneNumber).toBe('+254712345678');
      expect(dto.countryCode).toBe('KE');
    });
  });

  describe('invalid input', () => {
    it('should fail when phoneNumber is missing', async () => {
      const { constraints } = await getConstraints({ countryCode: 'KE' });

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
    });

    it('should fail when countryCode is missing', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+254712345678',
      });

      expect(constraints.countryCode).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'length']),
      );
    });

    it('should fail when both fields are missing', async () => {
      const { constraints } = await getConstraints({});

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
      expect(constraints.countryCode).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'length']),
      );
    });

    it('should fail when phoneNumber is not a string', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: 254712345678,
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isString', 'matches']),
      );
    });

    it('should fail when countryCode is not a string', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 254,
      });

      expect(constraints.countryCode).toEqual(
        expect.arrayContaining(['isString', 'length']),
      );
    });

    it('should fail when phoneNumber is missing the leading plus sign', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '254712345678',
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
    });

    it('should fail when phoneNumber has a leading zero after the plus sign', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+0254712345678',
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
    });

    it('should fail when phoneNumber contains letters', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+25471234567a',
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
    });

    it('should fail when phoneNumber is too short', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+2',
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
    });

    it('should fail when phoneNumber is too long', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+1234567890123456',
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
    });

    it('should fail when countryCode is shorter than 2 characters', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'K',
      });

      expect(constraints.countryCode).toEqual(['length']);
    });

    it('should fail when countryCode is longer than 3 characters', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'KENY',
      });

      expect(constraints.countryCode).toEqual(['length']);
    });
  });

  describe('edge cases', () => {
    it('should fail for empty strings', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '',
        countryCode: '',
      });

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isNotEmpty', 'matches']),
      );
      expect(constraints.countryCode).toEqual(
        expect.arrayContaining(['isNotEmpty', 'length']),
      );
    });

    it('should fail for whitespace-only strings', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '   ',
        countryCode: '  ',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
      expect(constraints.countryCode).toEqual(['length']);
    });

    it('should fail for a phone number with only one digit after the plus sign', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+1',
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
    });

    it('should accept a phone number with exactly 15 digits after the plus sign', async () => {
      const { errors } = await getConstraints({
        phoneNumber: '+123456789012345',
        countryCode: 'KE',
      });

      expect(errors).toHaveLength(0);
    });

    it('should fail for a phone number with 16 digits after the plus sign', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+1234567890123456',
        countryCode: 'KE',
      });

      expect(constraints.phoneNumber).toEqual(['matches']);
    });

    it('should fail for countryCode of length 1', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'K',
      });

      expect(constraints.countryCode).toEqual(['length']);
    });

    it('should accept countryCode of length 2', async () => {
      const { errors } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'KE',
      });

      expect(errors).toHaveLength(0);
    });

    it('should accept countryCode of length 3', async () => {
      const { errors } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'KEN',
      });

      expect(errors).toHaveLength(0);
    });

    it('should fail for countryCode of length 4', async () => {
      const { constraints } = await getConstraints({
        phoneNumber: '+254712345678',
        countryCode: 'KENY',
      });

      expect(constraints.countryCode).toEqual(['length']);
    });
  });

  describe('error messages', () => {
    it('should return the exact custom message for the matches constraint', async () => {
      const dto = plainToInstance(SendOtpDto, {
        phoneNumber: '254712345678',
        countryCode: 'KE',
      });

      const errors = await validate(dto);
      const phoneError = errors.find((e) => e.property === 'phoneNumber');

      expect(phoneError).toBeDefined();
      expect(phoneError?.constraints?.matches).toBe(E164_MESSAGE);
    });

    it('should return the exact custom message for non-string phoneNumber', async () => {
      const dto = plainToInstance(SendOtpDto, {
        phoneNumber: 254712345678,
        countryCode: 'KE',
      });

      const errors = await validate(dto);
      const phoneError = errors.find((e) => e.property === 'phoneNumber');

      expect(phoneError?.constraints?.matches).toBe(E164_MESSAGE);
    });
  });
});