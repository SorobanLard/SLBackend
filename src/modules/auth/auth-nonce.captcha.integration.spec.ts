import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import * as request from 'supertest';
import axios from 'axios';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ReferralsService } from '../referrals/referrals.service';
import { SessionsService } from './sessions.service';
import { RefreshTokenService } from './refresh-token.service';

const JWT_SECRET = 'integration-test-secret-0123456789';
const CAPTCHA_SECRET = 'captcha-test-secret';
const CAPTCHA_VERIFY_URL = 'https://captcha.test/siteverify';
const ADDRESS = 'GABCDEF';
const VALID_TOKEN = 'captcha-ok';

/**
 * Boots the real AuthController, CaptchaService and AuthService.
 * Only the external CAPTCHA provider (HTTP) and the persistence/service
 * dependencies behind AuthService are doubled, so the status codes, response
 * bodies and the in-memory nonce store are exercised exactly as in production.
 */
describe('Enforce CAPTCHA on auth nonce issuance (integration)', () => {
  let app: INestApplication;
  let authService: AuthService;
  let postSpy: jest.SpyInstance;

  // Deterministic provider double: succeeds only for VALID_TOKEN.
  const providerRespondsWith = (data: unknown, status = 200) =>
    postSpy.mockImplementation(async (_url: string, body: string) => {
      const params = new URLSearchParams(body);
      if (params.get('response') === VALID_TOKEN && status === 200) {
        return { status, data: { success: true } };
      }
      return { status, data };
    });

  const nonceStoreFor = (address: string) =>
    (authService as unknown as { nonces: Map<string, unknown> }).nonces.get(address);

  beforeEach(async () => {
    postSpy = jest.spyOn(axios, 'post');
    providerRespondsWith({ success: false, 'error-codes': ['invalid-input-response'] });

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: JWT_SECRET })],
      controllers: [AuthController],
      providers: [
        AuthService,
        CaptchaService,
        { provide: PrismaService, useValue: {} },
        { provide: ReferralsService, useValue: {} },
        { provide: SessionsService, useValue: {} },
        { provide: RefreshTokenService, useValue: {} },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, fallback?: unknown) =>
              ({
                CAPTCHA_SECRET_KEY: CAPTCHA_SECRET,
                CAPTCHA_VERIFY_URL,
                CAPTCHA_MAX_FAILURES: '5',
                CAPTCHA_BLOCK_DURATION_SECONDS: '900',
              })[key] ?? fallback,
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    authService = app.get(AuthService);
  });

  afterEach(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  describe('verified CAPTCHA', () => {
    it('issues a nonce bound to the address and stores it for login', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: ADDRESS, captchaToken: VALID_TOKEN });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        nonce: expect.stringMatching(new RegExp(`^sorobanlard:${ADDRESS}:\\d+:`)),
        address: ADDRESS,
      });
      expect(nonceStoreFor(ADDRESS)).toMatchObject({
        nonce: response.body.nonce,
        consumed: false,
      });
    });

    it('verifies the token with the provider using the configured secret and client IP', async () => {
      await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: ADDRESS, captchaToken: VALID_TOKEN });

      expect(postSpy).toHaveBeenCalledTimes(1);
      const [url, body, config] = postSpy.mock.calls[0];
      const params = new URLSearchParams(body);
      expect(url).toBe(CAPTCHA_VERIFY_URL);
      expect(params.get('secret')).toBe(CAPTCHA_SECRET);
      expect(params.get('response')).toBe(VALID_TOKEN);
      expect(params.has('remoteip')).toBe(true);
      expect(config).toMatchObject({ headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    });

    it('accepts the token from the x-captcha-token header', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: ADDRESS })
        .set('x-captcha-token', VALID_TOKEN);

      expect(response.status).toBe(200);
      expect(response.body.address).toBe(ADDRESS);
      expect(nonceStoreFor(ADDRESS)).toBeDefined();
    });
  });

  describe('missing or rejected CAPTCHA', () => {
    it('returns 400 when no CAPTCHA token is supplied and never contacts the provider', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: ADDRESS });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        statusCode: 400,
        message: 'CAPTCHA token is required',
      });
      expect(postSpy).not.toHaveBeenCalled();
      expect(nonceStoreFor(ADDRESS)).toBeUndefined();
    });

    it('returns 401 when the provider rejects the token and creates no nonce', async () => {
      const generateSpy = jest.spyOn(authService, 'generateNonce');

      const response = await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: ADDRESS, captchaToken: 'captcha-bad' });

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        statusCode: 401,
        message: 'CAPTCHA verification failed',
      });
      expect(generateSpy).not.toHaveBeenCalled();
      expect(nonceStoreFor(ADDRESS)).toBeUndefined();
    });

    it('returns 503 when the provider is unavailable and creates no nonce', async () => {
      postSpy.mockRejectedValue(new Error('socket hang up'));
      const generateSpy = jest.spyOn(authService, 'generateNonce');

      const response = await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: ADDRESS, captchaToken: VALID_TOKEN });

      expect(response.status).toBe(503);
      expect(response.body).toMatchObject({
        statusCode: 503,
        message: 'CAPTCHA verification is unavailable',
      });
      expect(generateSpy).not.toHaveBeenCalled();
      expect(nonceStoreFor(ADDRESS)).toBeUndefined();
    });

    it('stores no nonce for a failed attempt even after another address was verified', async () => {
      await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: ADDRESS, captchaToken: VALID_TOKEN });
      expect(nonceStoreFor(ADDRESS)).toBeDefined();

      const failed = await request(app.getHttpServer())
        .get('/auth/nonce')
        .query({ address: 'GOTHER', captchaToken: 'captcha-bad' });

      expect(failed.status).toBe(401);
      expect(nonceStoreFor('GOTHER')).toBeUndefined();
    });
  });
});
