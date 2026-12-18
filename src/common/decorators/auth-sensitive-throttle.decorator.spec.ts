import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { AuthSensitiveThrottle } from './auth-sensitive-throttle.decorator';
import { RoleThrottlerGuard } from '../guards/role-throttler.guard';

const THROTTLER_LIMIT = 'THROTTLER:LIMITdefault';
const THROTTLER_TTL = 'THROTTLER:TTLdefault';

describe('AuthSensitiveThrottle', () => {
  describe('decorator factory', () => {
    it('returns a function usable as a decorator', () => {
      const decorator = AuthSensitiveThrottle();

      expect(typeof decorator).toBe('function');
    });

    it('returns a function when custom limit and ttl are provided', () => {
      const decorator = AuthSensitiveThrottle(10, 30000);

      expect(typeof decorator).toBe('function');
    });
  });

  describe('default options', () => {
    it('applies default limit of 5 and ttl of 60000 to a method', () => {
      class TestController {
        @AuthSensitiveThrottle()
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(5);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(60000);
    });

    it('applies default limit of 5 and ttl of 60000 to a class', () => {
      @AuthSensitiveThrottle()
      class TestController {}

      expect(Reflect.getMetadata(THROTTLER_LIMIT, TestController)).toBe(5);
      expect(Reflect.getMetadata(THROTTLER_TTL, TestController)).toBe(60000);
    });
  });

  describe('custom options', () => {
    it('applies custom limit and ttl to a method', () => {
      class TestController {
        @AuthSensitiveThrottle(10, 30000)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(10);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(30000);
    });

    it('applies custom limit and ttl to a class', () => {
      @AuthSensitiveThrottle(20, 120000)
      class TestController {}

      expect(Reflect.getMetadata(THROTTLER_LIMIT, TestController)).toBe(20);
      expect(Reflect.getMetadata(THROTTLER_TTL, TestController)).toBe(120000);
    });
  });

  describe('guard registration', () => {
    it('registers RoleThrottlerGuard on a decorated method', () => {
      class TestController {
        @AuthSensitiveThrottle()
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      const guards = Reflect.getMetadata(GUARDS_METADATA, handler) as unknown[];

      expect(Array.isArray(guards)).toBe(true);
      expect(guards).toContain(RoleThrottlerGuard);
    });

    it('registers RoleThrottlerGuard on a decorated class', () => {
      @AuthSensitiveThrottle()
      class TestController {}

      const guards = Reflect.getMetadata(
        GUARDS_METADATA,
        TestController,
      ) as unknown[];

      expect(Array.isArray(guards)).toBe(true);
      expect(guards).toContain(RoleThrottlerGuard);
    });

    it('registers RoleThrottlerGuard when custom options are provided', () => {
      class TestController {
        @AuthSensitiveThrottle(3, 15000)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      const guards = Reflect.getMetadata(GUARDS_METADATA, handler) as unknown[];

      expect(guards).toContain(RoleThrottlerGuard);
    });
  });

  describe('edge cases', () => {
    it('passes through limit of 0 deterministically', () => {
      class TestController {
        @AuthSensitiveThrottle(0, 60000)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(0);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(60000);
    });

    it('passes through negative limit deterministically', () => {
      class TestController {
        @AuthSensitiveThrottle(-1, 60000)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(-1);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(60000);
    });

    it('passes through negative ttl deterministically', () => {
      class TestController {
        @AuthSensitiveThrottle(5, -1000)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(5);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(-1000);
    });

    it('passes through very large ttl deterministically', () => {
      const largeTtl = Number.MAX_SAFE_INTEGER;

      class TestController {
        @AuthSensitiveThrottle(5, largeTtl)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(5);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(largeTtl);
    });

    it('passes through ttl of 0 deterministically', () => {
      class TestController {
        @AuthSensitiveThrottle(5, 0)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(5);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(0);
    });
  });

  describe('composition', () => {
    it('composes metadata when applied to both a class and a method without throwing', () => {
      @AuthSensitiveThrottle(10, 30000)
      class TestController {
        @AuthSensitiveThrottle(2, 5000)
        handler(): void {
          // no-op
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );
      const handler = descriptor?.value as (...args: unknown[]) => unknown;

      expect(Reflect.getMetadata(THROTTLER_LIMIT, TestController)).toBe(10);
      expect(Reflect.getMetadata(THROTTLER_TTL, TestController)).toBe(30000);
      expect(Reflect.getMetadata(THROTTLER_LIMIT, handler)).toBe(2);
      expect(Reflect.getMetadata(THROTTLER_TTL, handler)).toBe(5000);

      const classGuards = Reflect.getMetadata(
        GUARDS_METADATA,
        TestController,
      ) as unknown[];
      const methodGuards = Reflect.getMetadata(
        GUARDS_METADATA,
        handler,
      ) as unknown[];

      expect(classGuards).toContain(RoleThrottlerGuard);
      expect(methodGuards).toContain(RoleThrottlerGuard);
    });

    it('does not mutate the original method implementation', () => {
      const result = 'original-result';

      class TestController {
        @AuthSensitiveThrottle()
        handler(): string {
          return result;
        }
      }

      const instance = new TestController();

      expect(instance.handler()).toBe(result);
    });
  });
});