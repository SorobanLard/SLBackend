import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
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

describe('Auth login invalid Stellar signatures (Integration)', () => {
  let app: INestApplication;

  // Deterministic identities: `keypair` owns the claimed address, `intruder` does not.
  const keypair = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 7));
  const stellarAddress = keypair.publicKey();
  const intruder = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 9));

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
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
    // Rate limiting is covered by auth.throttler.spec.ts; disable it here so
    // the many login attempts in this suite stay deterministic.
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.upsert.mockResolvedValue(user);
  });

  async function requestNonce(address: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .get('/auth/nonce')
      .query({ address, captchaToken: 'valid-token' });
    expect(res.status).toBe(200);
    return res.body.nonce as string;
  }

  function sign(signer: Keypair, nonce: string): string {
    return signer.sign(Buffer.from(nonce, 'utf-8')).toString('base64');
  }

  function expectRejectedWithoutTokens(res: request.Response, messageFragment: string) {
    expect(res.status).toBe(401);
    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 401,
        message: expect.stringContaining(messageFragment),
      }),
    );
    expect(res.body.accessToken).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();
    expect(res.body.user).toBeUndefined();
  }

  function expectNoSideEffects() {
    expect(prisma.user.upsert).not.toHaveBeenCalled();
    expect(refreshTokens.issueTokenPair).not.toHaveBeenCalled();
    expect(sessions.createSession).not.toHaveBeenCalled();
  }

  it('rejects a signature made by a different key and issues no tokens', async () => {
    const nonce = await requestNonce(stellarAddress);
    const loginBody = {
      stellarAddress,
      signedNonce: nonce,
      signature: sign(intruder, nonce),
    };

    const res = await request(app.getHttpServer()).post('/auth/login').send(loginBody);
    expectRejectedWithoutTokens(res, 'Signature verification failed');
    expectNoSideEffects();

    // The failed attempt burns the nonce: even the correct signature is refused afterwards.
    const retry = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ ...loginBody, signature: sign(keypair, nonce) });
    expectRejectedWithoutTokens(retry, 'Nonce has already been used');
    expectNoSideEffects();
  });

  it('rejects a corrupted signature and issues no tokens', async () => {
    const nonce = await requestNonce(stellarAddress);
    const valid = Buffer.from(sign(keypair, nonce), 'base64');
    valid[0] ^= 0xff; // flip bits so the 64-byte signature no longer verifies
    const loginBody = {
      stellarAddress,
      signedNonce: nonce,
      signature: valid.toString('base64'),
    };

    const res = await request(app.getHttpServer()).post('/auth/login').send(loginBody);
    expectRejectedWithoutTokens(res, 'Signature verification failed');
    expectNoSideEffects();
  });

  it('rejects a login whose address does not match the address the nonce was issued to', async () => {
    const nonce = await requestNonce(stellarAddress);

    // Intruder signs a valid nonce but claims an address that never requested one.
    const res = await request(app.getHttpServer()).post('/auth/login').send({
      stellarAddress: intruder.publicKey(),
      signedNonce: nonce,
      signature: sign(intruder, nonce),
    });
    expectRejectedWithoutTokens(res, 'No pending nonce found for this address');
    expectNoSideEffects();

    // The nonce issued to the real owner is untouched and still usable by them.
    const ownerRes = await request(app.getHttpServer()).post('/auth/login').send({
      stellarAddress,
      signedNonce: nonce,
      signature: sign(keypair, nonce),
    });
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body).toEqual(
      expect.objectContaining({ accessToken: 'access-jwt', refreshToken: 'refresh-jwt' }),
    );
    expect(refreshTokens.issueTokenPair).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'an invalid Stellar address',
      (_nonce: string) => ({ stellarAddress: 'not-a-stellar-address', signedNonce: _nonce, signature: 'c2ln' }),
      'Invalid Stellar address',
    ],
    [
      'an empty signature',
      (nonce: string) => ({ stellarAddress, signedNonce: nonce, signature: '' }),
      'Signature verification failed',
    ],
    [
      'a signature that is not base64 Ed25519 bytes',
      (nonce: string) => ({ stellarAddress, signedNonce: nonce, signature: '!!!not-base64!!!' }),
      'Signature verification failed',
    ],
    [
      'a signed nonce that differs from the issued nonce',
      (nonce: string) => ({
        stellarAddress,
        signedNonce: `${nonce}-tampered`,
        signature: sign(keypair, `${nonce}-tampered`),
      }),
      'Nonce mismatch',
    ],
  ])('rejects malformed payload with %s without issuing tokens', async (_label, build, messageFragment) => {
    const nonce = await requestNonce(stellarAddress);

    const res = await request(app.getHttpServer()).post('/auth/login').send(build(nonce));
    expectRejectedWithoutTokens(res, messageFragment);
    expectNoSideEffects();
  });
});
