import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { Keypair } from '@stellar/stellar-sdk';
import * as request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { RefreshTokenService } from './refresh-token.service';
import { SessionsService } from './sessions.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ReferralsService } from '../referrals/referrals.service';

describe('Auth login nonce replay (Integration)', () => {
  let app: INestApplication;

  // Deterministic Stellar identity so the signed challenge is reproducible.
  const keypair = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 7));
  const stellarAddress = keypair.publicKey();

  const user = { id: 'user-1', stellarAddress, googleId: null, role: 'STUDENT' };

  // Provider doubles: the real AuthService and AuthController run unchanged;
  // only external collaborators (DB, CAPTCHA, token signing, sessions) are faked.
  const prisma = {
    user: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  };
  const jwt = {
    decode: jest.fn().mockReturnValue({
      sub: 'user-1',
      jti: 'access-jti',
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  };
  const referrals = {
    validateCode: jest.fn(),
    trackSignup: jest.fn(),
  };
  const sessions = {
    createSession: jest.fn().mockResolvedValue(undefined),
  };
  const refreshTokens = {
    issueTokenPair: jest.fn().mockResolvedValue({
      accessToken: 'access-jwt',
      refreshToken: 'refresh-jwt',
    }),
  };
  const captchaService = {
    verifyBeforeNonce: jest.fn().mockResolvedValue(undefined),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([{ name: 'default', ttl: 60000, limit: 100 }]),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: ReferralsService, useValue: referrals },
        { provide: SessionsService, useValue: sessions },
        { provide: RefreshTokenService, useValue: refreshTokens },
        { provide: CaptchaService, useValue: captchaService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.upsert.mockResolvedValue(user);
  });

  it('accepts a signed challenge once and rejects its replay without further side effects', async () => {
    const server = app.getHttpServer();

    // 1. Client requests a challenge nonce.
    const nonceRes = await request(server)
      .get('/auth/nonce')
      .query({ address: stellarAddress, captchaToken: 'valid-token' });
    expect(nonceRes.status).toBe(200);
    expect(nonceRes.body).toEqual({ nonce: expect.any(String), address: stellarAddress });

    // 2. Client signs the nonce and completes login.
    const signedNonce = nonceRes.body.nonce as string;
    const signature = keypair.sign(Buffer.from(signedNonce, 'utf-8')).toString('base64');
    const loginBody = { stellarAddress, signedNonce, signature };

    const loginRes = await request(server).post('/auth/login').send(loginBody);
    expect(loginRes.status).toBe(200);
    expect(loginRes.body).toEqual(
      expect.objectContaining({
        accessToken: 'access-jwt',
        refreshToken: 'refresh-jwt',
        user: expect.objectContaining({ id: 'user-1', stellarAddress }),
      }),
    );

    // Resulting state after the first login.
    expect(prisma.user.upsert).toHaveBeenCalledTimes(1);
    expect(refreshTokens.issueTokenPair).toHaveBeenCalledTimes(1);
    expect(sessions.createSession).toHaveBeenCalledTimes(1);

    // 3. Replay the exact same signed challenge.
    const replayRes = await request(server).post('/auth/login').send(loginBody);
    expect(replayRes.status).toBe(401);
    expect(replayRes.body).toEqual(
      expect.objectContaining({
        statusCode: 401,
        message: expect.stringContaining('No pending nonce found'),
      }),
    );
    expect(replayRes.body.accessToken).toBeUndefined();
    expect(replayRes.body.refreshToken).toBeUndefined();

    // Replay must not create tokens, sessions, or user writes.
    expect(prisma.user.upsert).toHaveBeenCalledTimes(1);
    expect(refreshTokens.issueTokenPair).toHaveBeenCalledTimes(1);
    expect(sessions.createSession).toHaveBeenCalledTimes(1);
  });
});
