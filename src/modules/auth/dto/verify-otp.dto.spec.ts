import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { VerifyOtpDto } from './verify-otp.dto';

const PHONE_MESSAGE = 'Phone number must be in E.164 format (e.g., +254712345678)';
const OTP_MESSAGE = 'OTP must be a 6-digit number';

const validPayload = () => ({
  phoneNumber: '+254712345678',
  otp: '123456',
});

const getConstraints = async (payload: Record<string, unknown>) => {
  const dto = plainToInstance(VerifyOtpDto, payload);
  const errors = await validate(dto);
  return errors.reduce<Record<string, string[]>>((acc, error) => {
    acc[error.property] = Object.keys(error.constraints ?? {});
    return acc;
  }, {});
};

const getMessages = async (payload: Record<string, unknown>) => {
  const dto = plainToInstance(VerifyOtpDto, payload);
  const errors = await validate(dto);
  return errors.reduce<Record<string, string[]>>((acc, error) => {
    acc[error.property] = Object.values(error.constraints ?? {});
    return acc;
  }, {});
};

describe('VerifyOtpDto', () => {
  describe('success path', () => {
    it('passes validation with a valid E.164 phone number and 6-digit otp', async () => {
      const dto = plainToInstance(VerifyOtpDto, validPayload());

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.phoneNumber).toBe('+254712345678');
      expect(dto.otp).toBe('123456');
    });

    it('passes validation with a 1-digit phone number after "+"', async () => {
      const errors = await validate(
        plainToInstance(VerifyOtpDto, { phoneNumber: '+1', otp: '000000' }),
      );

      expect(errors).toHaveLength(0);
    });

    it('passes validation with a 15-digit phone number after "+"', async () => {
      const errors = await validate(
        plainToInstance(VerifyOtpDto, {
          phoneNumber: '+123456789012345',
          otp: '999999',
        }),
      );

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid input', () => {
    it('fails when phoneNumber is missing', async () => {
      const constraints = await getConstraints({ otp: '123456' });

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
    });

    it('fails when otp is missing', async () => {
      const constraints = await getConstraints({ phoneNumber: '+254712345678' });

      expect(constraints.otp).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
    });

    it('fails when both fields are missing', async () => {
      const constraints = await getConstraints({});

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
      expect(constraints.otp).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
    });

    it('fails when phoneNumber is not a string', async () => {
      const constraints = await getConstraints({
        phoneNumber: 254712345678,
        otp: '123456',
      });

      expect(constraints.phoneNumber).toContain('isString');
    });

    it('fails when otp is not a string', async () => {
      const constraints = await getConstraints({
        phoneNumber: '+254712345678',
        otp: 123456,
      });

      expect(constraints.otp).toContain('isString');
    });

    it.each([
      ['missing plus prefix', '254712345678'],
      ['leading zero after plus', '+0123456789'],
      ['contains letters', '+25471234abc'],
      ['contains spaces', '+254 712 345678'],
      ['contains symbols', '+254-712-345678'],
      ['too long (16 digits after +)', '+1234567890123456'],
      ['empty string', ''],
      ['whitespace only', '   '],
    ])('fails when phoneNumber is invalid: %s', async (_label, phoneNumber) => {
      const constraints = await getConstraints({ phoneNumber, otp: '123456' });

      expect(constraints.phoneNumber).toContain('matches');
    });

    it.each([
      ['contains letters', 'abcdef'],
      ['mixed letters and digits', '12a456'],
      ['5 digits', '12345'],
      ['7 digits', '1234567'],
      ['contains symbols', '12-456'],
      ['contains spaces', '12 456'],
      ['empty string', ''],
      ['whitespace only', '      '],
    ])('fails when otp is invalid: %s', async (_label, otp) => {
      const constraints = await getConstraints({ phoneNumber: '+254712345678', otp });

      expect(constraints.otp).toContain('matches');
    });
  });

  describe('edge cases', () => {
    it('rejects empty strings for both fields', async () => {
      const constraints = await getConstraints({ phoneNumber: '', otp: '' });

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isNotEmpty', 'matches']),
      );
      expect(constraints.otp).toEqual(
        expect.arrayContaining(['isNotEmpty', 'matches']),
      );
    });

    it('rejects whitespace-only values for both fields', async () => {
      const constraints = await getConstraints({ phoneNumber: '   ', otp: '   ' });

      expect(constraints.phoneNumber).toContain('matches');
      expect(constraints.otp).toContain('matches');
    });

    it('rejects a phone number with only "+"', async () => {
      const constraints = await getConstraints({ phoneNumber: '+', otp: '123456' });

      expect(constraints.phoneNumber).toContain('matches');
    });

    it('rejects a phone number with 16 digits after "+"', async () => {
      const constraints = await getConstraints({
        phoneNumber: '+1234567890123456',
        otp: '123456',
      });

      expect(constraints.phoneNumber).toContain('matches');
    });

    it('rejects null values for both fields', async () => {
      const constraints = await getConstraints({ phoneNumber: null, otp: null });

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
      expect(constraints.otp).toEqual(
        expect.arrayContaining(['isNotEmpty', 'isString', 'matches']),
      );
    });
  });

  describe('error messages', () => {
    it('returns the exact custom message for an invalid phoneNumber', async () => {
      const messages = await getMessages({ phoneNumber: '254712345678', otp: '123456' });

      expect(messages.phoneNumber).toContain(PHONE_MESSAGE);
    });

    it('returns the exact custom message for an invalid otp', async () => {
      const messages = await getMessages({ phoneNumber: '+254712345678', otp: '12345' });

      expect(messages.otp).toContain(OTP_MESSAGE);
    });

    it('returns deterministic constraint names for invalid input', async () => {
      const constraints = await getConstraints({ phoneNumber: 'invalid', otp: 'abc' });

      expect(constraints.phoneNumber).toEqual(
        expect.arrayContaining(['matches']),
      );
      expect(constraints.otp).toEqual(expect.arrayContaining(['matches']));
    });
  });
});