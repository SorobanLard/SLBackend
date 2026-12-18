import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { Strategy as PassportGoogleStrategy } from 'passport-google-oauth20';

import { GoogleAuthService } from './google-auth.service';
import { GoogleStrategy } from './google.strategy';

jest.mock('passport-google-oauth20', () => {
  const actual = jest.requireActual('passport-google-oauth20');
  return {
    ...actual,
    Strategy: jest.fn(),
  };
});

describe('GoogleStrategy', () => {
  let strategy: GoogleStrategy;
  let configService: { get: jest.Mock };
  let googleAuthService: { verifyIdToken: jest.Mock };

  const clientID = 'test-google-client-id';
  const clientSecret = 'test-google-client-secret';
  const callbackURL = 'http://localhost:3000/auth/google/callback';

  const buildConfigService = (overrides: Record<string, string | undefined> = {}) => {
    const values: Record<string, string | undefined> = {
      GOOGLE_CLIENT_ID: clientID,
      GOOGLE_CLIENT_SECRET: clientSecret,
      GOOGLE_CALLBACK_URL: callbackURL,
      ...overrides,
    };
    return {
      get: jest.fn((key: string) => values[key]),
    };
  };

  beforeEach(async () => {
    (PassportGoogleStrategy as unknown as jest.Mock).mockClear();

    configService = buildConfigService();
    googleAuthService = {
      verifyIdToken: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoogleStrategy,
        { provide: ConfigService, useValue: configService },
        { provide: GoogleAuthService, useValue: googleAuthService },
      ],
    }).compile();

    strategy = module.get<GoogleStrategy>(GoogleStrategy);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('construction', () => {
    it('passes the correct options to passport-google-oauth20 Strategy', () => {
      expect(PassportGoogleStrategy).toHaveBeenCalledTimes(1);
      expect(PassportGoogleStrategy).toHaveBeenCalledWith(
        expect.objectContaining({
          clientID,
          clientSecret,
          callbackURL,
          scope: ['email', 'profile'],
          passReqToCallback: true,
        }),
        expect.any(Function),
      );
    });

    it('reads the expected config keys', () => {
      expect(configService.get).toHaveBeenCalledWith('GOOGLE_CLIENT_ID');
      expect(configService.get).toHaveBeenCalledWith('GOOGLE_CLIENT_SECRET');
      expect(configService.get).toHaveBeenCalledWith('GOOGLE_CALLBACK_URL');
    });

    it('falls back to the default callback URL when GOOGLE_CALLBACK_URL is not set', async () => {
      (PassportGoogleStrategy as unknown as jest.Mock).mockClear();

      const fallbackConfigService = buildConfigService({
        GOOGLE_CALLBACK_URL: undefined,
      });

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          GoogleStrategy,
          { provide: ConfigService, useValue: fallbackConfigService },
          { provide: GoogleAuthService, useValue: googleAuthService },
        ],
      }).compile();

      module.get<GoogleStrategy>(GoogleStrategy);

      expect(PassportGoogleStrategy).toHaveBeenCalledTimes(1);
      const [options] = (PassportGoogleStrategy as unknown as jest.Mock).mock.calls[0];
      expect(options.callbackURL).toBeDefined();
      expect(typeof options.callbackURL).toBe('string');
      expect(options.callbackURL.length).toBeGreaterThan(0);
      expect(options.callbackURL).not.toBe(callbackURL);
    });
  });

  describe('validate', () => {
    const idToken = 'valid-id-token';
    const profile = {
      id: 'google-user-id',
      emails: [{ value: 'User@Example.com', verified: true }],
    } as any;
    const identity = {
      googleId: 'google-user-id',
      email: 'user@example.com',
    } as any;

    it('returns the identity from verifyIdToken on the success path', async () => {
      googleAuthService.verifyIdToken.mockResolvedValue(identity);

      const result = await strategy.validate(
        {} as any,
        idToken,
        'refresh-token',
        profile,
        {} as any,
      );

      expect(googleAuthService.verifyIdToken).toHaveBeenCalledTimes(1);
      expect(googleAuthService.verifyIdToken).toHaveBeenCalledWith(idToken);
      expect(result).toBe(identity);
    });

    it('throws UnauthorizedException when params.id_token is missing', async () => {
      await expect(
        strategy.validate({} as any, undefined as any, 'refresh-token', profile, {} as any),
      ).rejects.toThrow(new UnauthorizedException('Google did not return an ID token'));

      expect(googleAuthService.verifyIdToken).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when params.id_token is an empty string', async () => {
      await expect(
        strategy.validate({} as any, '', 'refresh-token', profile, {} as any),
      ).rejects.toThrow(new UnauthorizedException('Google did not return an ID token'));

      expect(googleAuthService.verifyIdToken).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when profile.emails is missing', async () => {
      const profileWithoutEmails = { id: 'google-user-id' } as any;

      await expect(
        strategy.validate({} as any, idToken, 'refresh-token', profileWithoutEmails, {} as any),
      ).rejects.toThrow(UnauthorizedException);

      expect(googleAuthService.verifyIdToken).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when profile.emails is empty', async () => {
      const profileWithEmptyEmails = { id: 'google-user-id', emails: [] } as any;

      await expect(
        strategy.validate({} as any, idToken, 'refresh-token', profileWithEmptyEmails, {} as any),
      ).rejects.toThrow(UnauthorizedException);

      expect(googleAuthService.verifyIdToken).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when the profile email is not verified', async () => {
      const unverifiedProfile = {
        id: 'google-user-id',
        emails: [{ value: 'user@example.com', verified: false }],
      } as any;

      await expect(
        strategy.validate({} as any, idToken, 'refresh-token', unverifiedProfile, {} as any),
      ).rejects.toThrow(UnauthorizedException);

      expect(googleAuthService.verifyIdToken).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when identity.googleId does not match profile.id', async () => {
      googleAuthService.verifyIdToken.mockResolvedValue({
        googleId: 'different-google-id',
        email: 'user@example.com',
      });

      await expect(
        strategy.validate({} as any, idToken, 'refresh-token', profile, {} as any),
      ).rejects.toThrow(UnauthorizedException);

      expect(googleAuthService.verifyIdToken).toHaveBeenCalledWith(idToken);
    });

    it('throws UnauthorizedException when identity.email does not match profile email', async () => {
      googleAuthService.verifyIdToken.mockResolvedValue({
        googleId: 'google-user-id',
        email: 'other@example.com',
      });

      await expect(
        strategy.validate({} as any, idToken, 'refresh-token', profile, {} as any),
      ).rejects.toThrow(UnauthorizedException);

      expect(googleAuthService.verifyIdToken).toHaveBeenCalledWith(idToken);
    });

    it('compares emails case-insensitively', async () => {
      googleAuthService.verifyIdToken.mockResolvedValue({
        googleId: 'google-user-id',
        email: 'USER@EXAMPLE.COM',
      });

      const result = await strategy.validate(
        {} as any,
        idToken,
        'refresh-token',
        profile,
        {} as any,
      );

      expect(googleAuthService.verifyIdToken).toHaveBeenCalledWith(idToken);
      expect(result).toEqual({
        googleId: 'google-user-id',
        email: 'USER@EXAMPLE.COM',
      });
    });

    it('propagates errors thrown by verifyIdToken', async () => {
      const error = new Error('Invalid ID token');
      googleAuthService.verifyIdToken.mockRejectedValue(error);

      await expect(
        strategy.validate({} as any, idToken, 'refresh-token', profile, {} as any),
      ).rejects.toThrow(error);

      expect(googleAuthService.verifyIdToken).toHaveBeenCalledTimes(1);
      expect(googleAuthService.verifyIdToken).toHaveBeenCalledWith(idToken);
    });
  });
});