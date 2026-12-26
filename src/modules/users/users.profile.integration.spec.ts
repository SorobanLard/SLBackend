import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import {
  bearerAuthGuardDouble,
  createIntegrationApp,
  IntegrationApp,
  serviceDouble,
} from '../../common/testing/api-integration.harness';

/**
 * Integration suite for the authenticated `/users/me` endpoints.
 * Uses the real controller and global validation; only the service and the
 * JWT guard are doubled, so no database or token issuer is needed.
 */
describe('Users profile API (Integration)', () => {
  let api: IntegrationApp;
  const usersService = serviceDouble('findById', 'updateProfile');

  const student = { id: 'user-1', role: 'STUDENT' };
  const authHeaders = { Authorization: 'Bearer student-token' };

  beforeEach(async () => {
    jest.clearAllMocks();
    usersService.findById.mockResolvedValue({ id: 'user-1', name: 'Jane', email: 'jane@example.com' });
    usersService.updateProfile.mockImplementation(async (_userId, dto) => ({
      id: 'user-1',
      ...dto,
    }));

    api = await createIntegrationApp({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
      guards: [
        {
          guard: JwtAuthGuard,
          double: bearerAuthGuardDouble({ 'student-token': student }),
        },
      ],
    });
  });

  afterEach(async () => {
    await api.close();
  });

  describe('GET /users/me', () => {
    it('returns 401 without a bearer token and does not touch the service', async () => {
      const res = await api.api.get('/users/me');

      expect(res.status).toBe(401);
      expect(usersService.findById).not.toHaveBeenCalled();
    });

    it('returns the authenticated user profile for the token owner', async () => {
      const res = await api.api.get('/users/me', { headers: authHeaders });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ id: 'user-1', name: 'Jane', email: 'jane@example.com' });
      expect(usersService.findById).toHaveBeenCalledWith('user-1');
    });
  });

  describe('PATCH /users/me', () => {
    it('persists a valid profile update and returns the updated shape', async () => {
      const res = await api.api.patch('/users/me', {
        headers: authHeaders,
        body: { name: 'Jane Doe', bio: 'Engineer' },
      });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ id: 'user-1', name: 'Jane Doe', bio: 'Engineer' });
      expect(usersService.updateProfile).toHaveBeenCalledWith('user-1', {
        name: 'Jane Doe',
        bio: 'Engineer',
      });
    });

    it('rejects an invalid email with 400 and writes nothing', async () => {
      const res = await api.api.patch('/users/me', {
        headers: authHeaders,
        body: { email: 'not-an-email' },
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toEqual(expect.arrayContaining([expect.stringMatching(/email/)]));
      expect(usersService.updateProfile).not.toHaveBeenCalled();
    });

    it('strips non-whitelisted fields so a client cannot escalate its role', async () => {
      const res = await api.api.patch('/users/me', {
        headers: authHeaders,
        body: { name: 'Jane', role: 'ADMIN' },
      });

      expect(res.status).toBe(200);
      const [userId, dto] = usersService.updateProfile.mock.calls[0];
      expect(userId).toBe('user-1');
      expect(dto).toEqual({ name: 'Jane' });
      expect(dto).not.toHaveProperty('role');
    });

    it('returns 401 without a bearer token and writes nothing', async () => {
      const res = await api.api.patch('/users/me', { body: { name: 'Mallory' } });

      expect(res.status).toBe(401);
      expect(usersService.updateProfile).not.toHaveBeenCalled();
    });
  });
});
