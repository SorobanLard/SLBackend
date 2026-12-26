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

describe('Auth login with a valid signed nonce (Integration)', () => {
  let app: INestApplication;

  // Deterministic Stellar identity so the signed challenge is reproducible.
  const keypair = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 9));
  const stellarAddress = keypair.publicKey();

  const createdUser = { id: 'user-42', stellarAddress, googleId: null, role: 'STUDENT' };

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
      sub: 'user-42',
      jti: 'access-jti-42',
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
    prisma.user.upsert.mockResolvedValue(createdUser);
  });

  async function requestNonce(): Promise<string> {
    const res = await request(app.getHttpServer())
      .get('/auth/nonce')
      .query({ address: stellarAddress, captchaToken: 'valid-token' });
    expect(res.status).toBe(200);
    return res.body.nonce as string;
  }

  function sign(nonce: string): string {
    return keypair.sign(Buffer.from(nonce, 'utf-8')).toString('base64');
  }

  it('returns the token pair and user for a valid signed nonce', async () => {
    const nonce = await requestNonce();

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ stellarAddress, signedNonce: nonce, signature: sign(nonce) });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      accessToken: 'access-jwt',
      refreshToken: 'refresh-jwt',
      user: expect.objectContaining({ id: 'user-42', stellarAddress, role: 'STUDENT' }),
    });
  });

  it('persists a new user and records the access-token session', async () => {
    const nonce = await requestNonce();

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ stellarAddress, signedNonce: nonce, signature: sign(nonce) })
      .expect(200);

    expect(prisma.user.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.user.upsert).toHaveBeenCalledWith({
      where: { stellarAddress },
      create: { stellarAddress, role: 'STUDENT' },
      update: { updatedAt: expect.any(Date) },
    });

    expect(refreshTokens.issueTokenPair).toHaveBeenCalledWith(createdUser);
    expect(sessions.createSession).toHaveBeenCalledTimes(1);
    expect(sessions.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-42', jti: 'access-jti-42' }),
    );
  });

  it('registers the requested INSTRUCTOR role on first login', async () => {
    prisma.user.upsert.mockResolvedValue({ ...createdUser, role: 'INSTRUCTOR' });
    const nonce = await requestNonce();

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ stellarAddress, signedNonce: nonce, signature: sign(nonce), role: 'INSTRUCTOR' });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual(expect.objectContaining({ role: 'INSTRUCTOR' }));
    expect(prisma.user.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { stellarAddress, role: 'INSTRUCTOR' } }),
    );
  });

  it('consumes the nonce so a successful login cannot be repeated with the same signature', async () => {
    const nonce = await requestNonce();
    const loginBody = { stellarAddress, signedNonce: nonce, signature: sign(nonce) };

    await request(app.getHttpServer()).post('/auth/login').send(loginBody).expect(200);

    const repeat = await request(app.getHttpServer()).post('/auth/login').send(loginBody);
    expect(repeat.status).toBe(401);
    expect(repeat.body.accessToken).toBeUndefined();
    expect(prisma.user.upsert).toHaveBeenCalledTimes(1);
    expect(sessions.createSession).toHaveBeenCalledTimes(1);
  });

  it('issues a fresh nonce for the next login, which is accepted independently', async () => {
    const firstNonce = await requestNonce();
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ stellarAddress, signedNonce: firstNonce, signature: sign(firstNonce) })
      .expect(200);

    const secondNonce = await requestNonce();
    expect(secondNonce).not.toBe(firstNonce);

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ stellarAddress, signedNonce: secondNonce, signature: sign(secondNonce) });

    expect(res.status).toBe(200);
    expect(refreshTokens.issueTokenPair).toHaveBeenCalledTimes(2);
    expect(sessions.createSession).toHaveBeenCalledTimes(2);
  });
});
