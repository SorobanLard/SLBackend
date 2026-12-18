import { ExecutionContext } from '@nestjs/common';
import { CurrentUser } from './current-user.decorator';

type CurrentUserFactory = (data: unknown, ctx: ExecutionContext) => unknown;

const getFactory = (): CurrentUserFactory => {
  const decorator = CurrentUser() as unknown as {
    factory?: CurrentUserFactory;
  };

  if (typeof decorator.factory !== 'function') {
    throw new Error('CurrentUser decorator does not expose a factory function');
  }

  return decorator.factory;
};

const createContext = (request: Record<string, unknown>): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  }) as unknown as ExecutionContext;

describe('CurrentUser decorator', () => {
  const factory = getFactory();

  describe('success path', () => {
    it('returns the full request.user object when no data argument is provided', () => {
      const user = { id: 'user-1', email: 'user@example.com', roles: ['admin'] };
      const ctx = createContext({ user });

      const result = factory(undefined, ctx);

      expect(result).toBe(user);
      expect(result).toEqual({ id: 'user-1', email: 'user@example.com', roles: ['admin'] });
    });

    it('returns the requested property when a string data argument is provided', () => {
      const user = { id: 'user-1', email: 'user@example.com' };
      const ctx = createContext({ user });

      expect(factory('id', ctx)).toBe('user-1');
      expect(factory('email', ctx)).toBe('user@example.com');
    });

    it('reads the user from the HTTP request returned by switchToHttp().getRequest()', () => {
      const user = { id: 'user-42' };
      const getRequest = jest.fn().mockReturnValue({ user });
      const switchToHttp = jest.fn().mockReturnValue({ getRequest });
      const ctx = { switchToHttp } as unknown as ExecutionContext;

      const result = factory('id', ctx);

      expect(result).toBe('user-42');
      expect(switchToHttp).toHaveBeenCalledTimes(1);
      expect(getRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe('missing or invalid user', () => {
    it('returns undefined without throwing when request.user is undefined', () => {
      const ctx = createContext({});

      expect(() => factory(undefined, ctx)).not.toThrow();
      expect(factory(undefined, ctx)).toBeUndefined();
      expect(factory('id', ctx)).toBeUndefined();
    });

    it('returns undefined when the requested property is missing from request.user', () => {
      const ctx = createContext({ user: { id: 'user-1' } });

      expect(factory('email', ctx)).toBeUndefined();
      expect(factory('nonExistentProperty', ctx)).toBeUndefined();
    });

    it('returns undefined when request.user is null', () => {
      const ctx = createContext({ user: null });

      expect(factory(undefined, ctx)).toBeNull();
      expect(factory('id', ctx)).toBeUndefined();
    });

    it('returns deterministic results for falsy property values', () => {
      const user = { id: '', count: 0, active: false, nickname: null };
      const ctx = createContext({ user });

      expect(factory('id', ctx)).toBe('');
      expect(factory('count', ctx)).toBe(0);
      expect(factory('active', ctx)).toBe(false);
      expect(factory('nickname', ctx)).toBeNull();
    });

    it('returns the full user object even when it is an empty object', () => {
      const user = {};
      const ctx = createContext({ user });

      expect(factory(undefined, ctx)).toBe(user);
      expect(factory('id', ctx)).toBeUndefined();
    });
  });

  describe('decorator usage', () => {
    it('can be applied to a controller method parameter without error', () => {
      class TestController {
        handler(@CurrentUser() user: unknown, @CurrentUser('id') userId: unknown): unknown {
          return { user, userId };
        }
      }

      const instance = new TestController();
      const user = { id: 'user-1' };

      expect(instance.handler(user, 'user-1')).toEqual({ user, userId: 'user-1' });
    });
  });
});