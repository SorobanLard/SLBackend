import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UserRole } from '@prisma/client';
import { Keypair } from '@stellar/stellar-sdk';
import * as request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { RefreshTokenService } from './refresh-token.service';
import { SessionsService } from './sessions.service';
import { JwtStrategy } from './jwt.strategy';
import { PrismaService } from '../../common/prisma/prisma.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ReferralsService } from '../referrals/referrals.service';

const JWT_SECRET = 'integration-test-secret-0123456789';

/**
 * Boots the real AuthController, AuthService, RefreshTokenService and JwtStrategy.
 * Only the CAPTCHA provider, the persistence boundary (PrismaService, backed by an
 * in-memory user table) and the session/referral services are doubled.
 * Nonces are really signed with a Stellar keypair so the signature check runs for real.
 */
describe('Register student accounts through login (integration)', () => {
  let app: INestApplication;
  let users: Map<string, { id: string; stellarAddress: string; role: UserRole }>;
  let prisma: {
    user: { findUnique: jest.Mock; upsert: jest.Mock };
    refreshToken: { create: jest.Mock };
    session: { findUnique: jest.Mock; update: jest.Mock };
  };
  let sessions: { createSession: jest.Mock };
  let captcha: { verifyBeforeNonce: jest.Mock };

  const keypair = Keypair.random();
  const ADDRESS = keypair.publicKey();

  const nonceFor = async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/nonce')
      .query({ address: ADDRESS, captchaToken: 'captcha-ok' });
    return response.body.nonce as string;
  };

  const login = async (nonce: string, role?: 'STUDENT' | 'INSTRUCTOR') =>
    request(app.getHttpServer())
      .post('/auth/login')
      .send({
        stellarAddress: ADDRESS,
        signedNonce: nonce,
        signature: keypair.sign(Buffer.from(nonce, 'utf-8')).toString('base64'),
        ...(role ? { role } : {}),
      });

  beforeEach(async () => {
    users = new Map();
    prisma = {
      user: {
        findUnique: jest.fn(async ({ where }: { where: { stellarAddress?: string; id?: string } }) =>
          where.stellarAddress
            ? (users.get(where.stellarAddress) ?? null)
            : ([...users.values()].find((u) => u.id === where.id) ?? null),
        ),
        upsert: jest.fn(async ({ where, create }: { where: { stellarAddress: string }; create: { role: UserRole } }) => {
          const existing = users.get(where.stellarAddress);
          if (existing) return existing;
          const created = { id: `user-${users.size + 1}`, stellarAddress: where.stellarAddress, role: create.role };
          users.set(where.stellarAddress, created);
          return created;
        }),
      },
      refreshToken: { create: jest.fn().mockResolvedValue({}) },
      session: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    sessions = { createSession: jest.fn().mockResolvedValue({}) };
    captcha = { verifyBeforeNonce: jest.fn().mockResolvedValue(undefined) };

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret: JWT_SECRET })],
      controllers: [AuthController],
      providers: [
        AuthService,
        RefreshTokenService,
        JwtStrategy,
        JwtAuthGuard,
        RolesGuard,
        { provide: CaptchaService, useValue: captcha },
        { provide: PrismaService, useValue: prisma },
        { provide: ReferralsService, useValue: {} },
        { provide: SessionsService, useValue: sessions },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, fallback?: unknown) =>
              (key === 'JWT_SECRET' ? JWT_SECRET : undefined) ?? fallback,
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('registering a new address without a role', () => {
    it('returns tokens and the user with role STUDENT', async () => {
      const response = await login(await nonceFor());

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        user: expect.objectContaining({ stellarAddress: ADDRESS, role: 'STUDENT' }),
      });
    });

    it('persists exactly one account with role STUDENT and tracks the access-token session', async () => {
      const response = await login(await nonceFor());

      expect(users.size).toBe(1);
      expect(users.get(ADDRESS)).toMatchObject({ stellarAddress: ADDRESS, role: 'STUDENT' });
      expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
      expect(sessions.createSession).toHaveBeenCalledWith(
        expect.objectContaining({ userId: response.body.user.id }),
      );
    });
  });

  describe('repeat login', () => {
    it('reuses the same user without creating a duplicate account', async () => {
      const first = await login(await nonceFor());
      const second = await login(await nonceFor());

      expect(second.status).toBe(200);
      expect(second.body.user.id).toBe(first.body.user.id);
      expect(users.size).toBe(1);
      expect(users.get(ADDRESS)).toMatchObject({ role: 'STUDENT' });
    });
  });
});
