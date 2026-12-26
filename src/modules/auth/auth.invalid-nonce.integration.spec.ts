import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { Keypair, StrKey } from '@stellar/stellar-sdk';
import * as request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { RefreshTokenService } from './refresh-token.service';
import { SessionsService } from './sessions.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ReferralsService } from '../referrals/referrals.service';

describe('Auth nonce invalid address requests (Integration)', () => {
  let app: INestApplication;

  // Deterministic Stellar identity used as the valid baseline address.
  const keypair = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 7));
  const stellarAddress = keypair.publicKey();

  // Provider doubles: the real AuthService and AuthController run unchanged;
  // only external collaborators (DB, CAPTCHA, token signing, sessions) are faked.
  const prisma = {
    user: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  };
  const jwt = { decode: jest.fn() };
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

  let authService: AuthService;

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
    authService = app.get(AuthService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(authService, 'generateNonce');
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.upsert.mockResolvedValue({ id: 'user-1', stellarAddress, googleId: null, role: 'STUDENT' });
  });

  it.each([
    ['a missing address', undefined],
    ['an empty address', ''],
    ['a malformed address', 'not-a-stellar-address'],
    ['an address with surrounding whitespace', ` ${stellarAddress} `],
    ['a secret seed instead of a public key', keypair.secret()],
    ['a contract (C...) address', StrKey.encodeContract(Buffer.alloc(32, 1))],
    ['a muxed (M...) address', StrKey.encodeMed25519PublicKey(Buffer.concat([Buffer.alloc(32, 7), Buffer.alloc(8, 1)]))],
  ])('rejects %s with 400 and issues no challenge', async (_label, address) => {
    const query: Record<string, string> = { captchaToken: 'valid-token' };
    if (address !== undefined) query.address = address;

    const res = await request(app.getHttpServer()).get('/auth/nonce').query(query);

    // Documented error contract: 400 with a message and no nonce payload.
    expect(res.status).toBe(400);
    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        message: expect.stringContaining('Invalid Stellar address'),
      }),
    );
    expect(res.body.nonce).toBeUndefined();

    // No challenge is created and CAPTCHA is not consumed for an invalid address.
    expect(authService.generateNonce).not.toHaveBeenCalled();
    expect(captchaService.verifyBeforeNonce).not.toHaveBeenCalled();

    // Resulting state: no user writes, tokens, or sessions.
    expect(prisma.user.upsert).not.toHaveBeenCalled();
    expect(refreshTokens.issueTokenPair).not.toHaveBeenCalled();
    expect(sessions.createSession).not.toHaveBeenCalled();
  });

  it('still issues a challenge for a valid address after rejected requests', async () => {
    await request(app.getHttpServer())
      .get('/auth/nonce')
      .query({ address: 'not-a-stellar-address', captchaToken: 'valid-token' });
    expect(authService.generateNonce).not.toHaveBeenCalled();

    const res = await request(app.getHttpServer())
      .get('/auth/nonce')
      .query({ address: stellarAddress, captchaToken: 'valid-token' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ nonce: expect.any(String), address: stellarAddress });
    expect(authService.generateNonce).toHaveBeenCalledTimes(1);
    expect(authService.generateNonce).toHaveBeenCalledWith(stellarAddress);
  });
});
