import { INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { Keypair } from '@stellar/stellar-sdk';
import * as request from 'supertest';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ReferralsService } from '../referrals/referrals.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { RefreshTokenService } from './refresh-token.service';
import { SessionsService } from './sessions.service';

/**
 * Integration suite for `GET /auth/nonce` (Sign-In With Stellar step 1).
 * Uses the real controller and AuthService so the nonce lifecycle is exercised
 * end-to-end through HTTP; only persistence, JWT, sessions and CAPTCHA are doubled.
 */
describe('Auth nonce (Integration)', () => {
  let app: INestApplication;
  let authService: AuthService;
  let now: number;
  let dateNowSpy: jest.SpyInstance;

  const keypair = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 1));
  const address = keypair.publicKey();
  const NONCE_TTL_MS = 5 * 60 * 1000;
  const CLOCK_SKEW_TOLERANCE_MS = 30_000;

  const prisma = {
    user: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  };
  const jwt = { decode: jest.fn() };
  const sessions = { createSession: jest.fn() };
  const refreshTokens = {
    issueTokenPair: jest.fn(),
  };
  const captchaService = {
    verifyBeforeNonce: jest.fn(),
  };

  const sign = (message: string) => keypair.sign(Buffer.from(message, 'utf-8')).toString('base64');

  const fetchNonce = async (stellarAddress = address) => {
    const res = await request(app.getHttpServer())
      .get('/auth/nonce')
      .query({ address: stellarAddress, captchaToken: 'valid-token' });
    return res;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    now = 1_700_000_000_000;
    dateNowSpy = jest.spyOn(Date, 'now').mockImplementation(() => now);

    // No decodable access token, so session tracking is skipped in login.
    jwt.decode.mockReturnValue(null);
    captchaService.verifyBeforeNonce.mockResolvedValue(undefined);
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.upsert.mockImplementation(async ({ create }) => ({
      id: 'user-1',
      role: 'STUDENT',
      stellarAddress: create.stellarAddress,
    }));
    refreshTokens.issueTokenPair.mockResolvedValue({
      accessToken: 'access-jwt',
      refreshToken: 'refresh-jwt',
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60000, limit: 100 }])],
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: ReferralsService, useValue: {} },
        { provide: SessionsService, useValue: sessions },
        { provide: RefreshTokenService, useValue: refreshTokens },
        { provide: JwtService, useValue: jwt },
        { provide: CaptchaService, useValue: captchaService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
    authService = moduleRef.get(AuthService);
  });

  afterEach(async () => {
    await app.close();
    dateNowSpy.mockRestore();
  });

  describe('valid challenge request', () => {
    it('returns 200 with a nonce bound to the requested address and verifies CAPTCHA first', async () => {
      const res = await fetchNonce();

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        nonce: expect.stringMatching(new RegExp(`^sorobanlard:${address}:`)),
        address,
      });
      expect(captchaService.verifyBeforeNonce).toHaveBeenCalledWith(
        'valid-token',
        expect.any(String),
      );
    });

    it('does not issue a nonce when CAPTCHA verification rejects the request', async () => {
      captchaService.verifyBeforeNonce.mockRejectedValue(
        new UnauthorizedException('CAPTCHA verification failed'),
      );
      const generateSpy = jest.spyOn(authService, 'generateNonce');

      const res = await fetchNonce();

      expect(res.status).toBe(401);
      expect(generateSpy).not.toHaveBeenCalled();
    });
  });

  describe('malformed address', () => {
    it.each([
      ['too short', 'GABC123'],
      ['not a Stellar key', 'not-a-stellar-address'],
      ['empty', ''],
      ['bad checksum', address.slice(0, -1) + (address.endsWith('A') ? 'B' : 'A')],
      ['secret seed instead of public key', keypair.secret()],
    ])('rejects %s with 400 and issues no nonce', async (_label, badAddress) => {
      const generateSpy = jest.spyOn(authService, 'generateNonce');

      const res = await fetchNonce(badAddress);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Invalid Stellar address/);
      expect(generateSpy).not.toHaveBeenCalled();
      expect(captchaService.verifyBeforeNonce).not.toHaveBeenCalled();
    });
  });

  describe('nonce lifecycle', () => {
    it('accepts a freshly issued nonce once at login, then rejects replay', async () => {
      const nonceRes = await fetchNonce();
      const nonce = nonceRes.body.nonce as string;

      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ stellarAddress: address, signedNonce: nonce, signature: sign(nonce) });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body).toEqual(
        expect.objectContaining({ accessToken: 'access-jwt', refreshToken: 'refresh-jwt' }),
      );
      expect(prisma.user.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { stellarAddress: address } }),
      );

      const replayRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ stellarAddress: address, signedNonce: nonce, signature: sign(nonce) });

      expect(replayRes.status).toBe(401);
      expect(replayRes.body.message).toMatch(/No pending nonce/);
      expect(prisma.user.upsert).toHaveBeenCalledTimes(1);
    });

    it('invalidates the previous nonce when a new one is requested for the same address', async () => {
      const first = (await fetchNonce()).body.nonce as string;
      const second = (await fetchNonce()).body.nonce as string;
      expect(second).not.toBe(first);

      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ stellarAddress: address, signedNonce: first, signature: sign(first) });

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Nonce mismatch/);
      expect(prisma.user.upsert).not.toHaveBeenCalled();
    });

    it('rejects a nonce presented after its TTL plus clock-skew tolerance', async () => {
      const nonce = (await fetchNonce()).body.nonce as string;

      now += NONCE_TTL_MS + CLOCK_SKEW_TOLERANCE_MS + 1;
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ stellarAddress: address, signedNonce: nonce, signature: sign(nonce) });

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Nonce has expired/);
      expect(prisma.user.upsert).not.toHaveBeenCalled();
    });

    it('rejects login for an address that never requested a nonce', async () => {
      const nonce = `sorobanlard:${address}:${now}:unrequested`;

      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ stellarAddress: address, signedNonce: nonce, signature: sign(nonce) });

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/No pending nonce/);
    });
  });
});
