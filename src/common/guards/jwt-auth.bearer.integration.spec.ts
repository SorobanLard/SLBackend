import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import * as request from 'supertest';
import { UsersController } from '../../modules/users/users.controller';
import { UsersService } from '../../modules/users/users.service';
import { JwtStrategy } from '../../modules/auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from './jwt-auth.guard';

const JWT_SECRET = 'integration-test-secret-0123456789';

// Signs tokens outside the Nest container so tests can forge bad ones on purpose.
const signer = new JwtService({ secret: JWT_SECRET });

const accessToken = (claims: Record<string, unknown> = {}) =>
  signer.sign({ sub: 'user-1', role: 'STUDENT', ...claims });

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

const FUTURE = () => new Date(Date.now() + 60_000);

/**
 * Boots the real JwtAuthGuard + JwtStrategy (passport-jwt) against UsersController.
 * Only the persistence boundary (PrismaService) and the service layer are doubled,
 * so the Authorization header is parsed and verified exactly as in production.
 */
describe('Bearer authentication on protected routes (integration)', () => {
  let app: INestApplication;
  let usersService: Record<'findById' | 'updateProfile' | 'getInstructorStats', jest.Mock>;
  let prisma: {
    user: { findUnique: jest.Mock };
    session: { findUnique: jest.Mock; update: jest.Mock };
  };

  const activeUser = {
    id: 'user-1',
    stellarAddress: 'GABC',
    googleId: null,
    role: 'STUDENT',
    isBanned: false,
    isSuspended: false,
    suspendedUntil: null,
  };

  beforeEach(async () => {
    usersService = {
      findById: jest.fn().mockResolvedValue({ id: 'user-1', name: 'Ada' }),
      updateProfile: jest.fn().mockResolvedValue({ id: 'user-1', name: 'Ada' }),
      getInstructorStats: jest.fn().mockResolvedValue({ revenue: 0 }),
    };
    prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(activeUser) },
      session: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
      },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret: JWT_SECRET })],
      controllers: [UsersController],
      providers: [
        JwtStrategy,
        JwtAuthGuard,
        { provide: UsersService, useValue: usersService },
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: { get: (key: string) => (key === 'JWT_SECRET' ? JWT_SECRET : undefined) },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('missing or malformed credentials', () => {
    it.each([
      ['no Authorization header', {}],
      ['a non-Bearer scheme', { Authorization: 'Basic dXNlcjpwYXNz' }],
      ['a Bearer header with no token', { Authorization: 'Bearer' }],
      ['a token that is not a JWT', bearer('not-a-jwt')],
      ['a token signed with another secret', bearer(signer.sign({ sub: 'user-1' }, { secret: 'some-other-secret-value' }))],
      ['an expired token', bearer(accessToken({ exp: Math.floor(Date.now() / 1000) - 60 }))],
    ])('returns 401 for %s and never reaches the handler or database', async (_label, headers) => {
      const response = await request(app.getHttpServer()).get('/users/me').set(headers);

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({ statusCode: 401 });
      expect(usersService.findById).not.toHaveBeenCalled();
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('valid bearer token', () => {
    it('GET /users/me passes the token subject to the handler and returns its profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set(bearer(accessToken()));

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ id: 'user-1', name: 'Ada' });
      expect(usersService.findById).toHaveBeenCalledWith('user-1');
    });

    it('GET /users/me/instructor-stats uses the stellarAddress from the live user record', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/me/instructor-stats')
        .set(bearer(accessToken()));

      expect(response.status).toBe(200);
      expect(usersService.getInstructorStats).toHaveBeenCalledWith('GABC');
    });

    it('PATCH /users/me forwards the body together with the authenticated user id', async () => {
      const response = await request(app.getHttpServer())
        .patch('/users/me')
        .set(bearer(accessToken()))
        .send({ name: 'Ada' });

      expect(response.status).toBe(200);
      expect(usersService.updateProfile).toHaveBeenCalledWith('user-1', { name: 'Ada' });
    });

    it('touches the session row when the token carries a jti', async () => {
      prisma.session.findUnique.mockResolvedValue({ revokedAt: null, expiresAt: FUTURE() });

      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set(bearer(accessToken({ jti: 'session-1' })));

      expect(response.status).toBe(200);
      expect(prisma.session.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { jti: 'session-1' } }),
      );
    });
  });

  describe('token whose account or session is no longer valid', () => {
    it('returns 401 when the user no longer exists', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set(bearer(accessToken()));

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('User no longer exists');
      expect(usersService.findById).not.toHaveBeenCalled();
    });

    it('returns 403 when the user is banned', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...activeUser, isBanned: true });

      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set(bearer(accessToken()));

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('User is banned');
      expect(usersService.findById).not.toHaveBeenCalled();
    });

    it('returns 401 when the session has been revoked', async () => {
      prisma.session.findUnique.mockResolvedValue({ revokedAt: new Date(), expiresAt: FUTURE() });

      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set(bearer(accessToken({ jti: 'session-1' })));

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Session has been revoked');
      expect(usersService.findById).not.toHaveBeenCalled();
    });

    it('returns 401 when the session has expired', async () => {
      prisma.session.findUnique.mockResolvedValue({ revokedAt: null, expiresAt: new Date(Date.now() - 1000) });

      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set(bearer(accessToken({ jti: 'session-1' })));

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Session has expired');
      expect(usersService.findById).not.toHaveBeenCalled();
    });
  });
});
