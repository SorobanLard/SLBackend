import 'reflect-metadata';
import { Cacheable, CACHE_NAMESPACE_KEY, CACHE_TTL_KEY } from './cache.decorator';

describe('Cacheable decorator', () => {
  const NAMESPACE = 'test-namespace';
  const TTL = 60;

  describe('when applied to a class', () => {
    it('should set CACHE_NAMESPACE_KEY metadata to the namespace', () => {
      @Cacheable(NAMESPACE)
      class TestClass {}

      expect(Reflect.getMetadata(CACHE_NAMESPACE_KEY, TestClass)).toBe(NAMESPACE);
    });

    it('should set CACHE_TTL_KEY metadata to the TTL when provided', () => {
      @Cacheable(NAMESPACE, TTL)
      class TestClass {}

      expect(Reflect.getMetadata(CACHE_TTL_KEY, TestClass)).toBe(TTL);
    });

    it('should leave CACHE_TTL_KEY unset when ttlSeconds is omitted', () => {
      @Cacheable(NAMESPACE)
      class TestClass {}

      expect(Reflect.getMetadata(CACHE_TTL_KEY, TestClass)).toBeUndefined();
    });

    it('should record a ttlSeconds of 0', () => {
      @Cacheable(NAMESPACE, 0)
      class TestClass {}

      expect(Reflect.getMetadata(CACHE_TTL_KEY, TestClass)).toBe(0);
    });

    it('should record negative TTL values deterministically', () => {
      @Cacheable(NAMESPACE, -10)
      class TestClass {}

      expect(Reflect.getMetadata(CACHE_TTL_KEY, TestClass)).toBe(-10);
    });

    it('should record an empty namespace string', () => {
      @Cacheable('')
      class TestClass {}

      expect(Reflect.getMetadata(CACHE_NAMESPACE_KEY, TestClass)).toBe('');
      expect(Reflect.getMetadata(CACHE_TTL_KEY, TestClass)).toBeUndefined();
    });

    it('should return the original class unchanged', () => {
      class OriginalClass {}

      const decorated = Cacheable(NAMESPACE, TTL)(OriginalClass);

      expect(decorated).toBe(OriginalClass);
    });
  });

  describe('when applied to a method', () => {
    it('should set CACHE_NAMESPACE_KEY metadata to the namespace', () => {
      class TestClass {
        @Cacheable(NAMESPACE)
        method(): string {
          return 'value';
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestClass.prototype,
        'method',
      );

      expect(
        Reflect.getMetadata(CACHE_NAMESPACE_KEY, descriptor!.value),
      ).toBe(NAMESPACE);
    });

    it('should set CACHE_TTL_KEY metadata to the TTL when provided', () => {
      class TestClass {
        @Cacheable(NAMESPACE, TTL)
        method(): string {
          return 'value';
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestClass.prototype,
        'method',
      );

      expect(Reflect.getMetadata(CACHE_TTL_KEY, descriptor!.value)).toBe(TTL);
    });

    it('should leave CACHE_TTL_KEY unset when ttlSeconds is omitted', () => {
      class TestClass {
        @Cacheable(NAMESPACE)
        method(): string {
          return 'value';
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestClass.prototype,
        'method',
      );

      expect(
        Reflect.getMetadata(CACHE_TTL_KEY, descriptor!.value),
      ).toBeUndefined();
    });

    it('should record a ttlSeconds of 0', () => {
      class TestClass {
        @Cacheable(NAMESPACE, 0)
        method(): string {
          return 'value';
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestClass.prototype,
        'method',
      );

      expect(Reflect.getMetadata(CACHE_TTL_KEY, descriptor!.value)).toBe(0);
    });

    it('should record negative TTL values deterministically', () => {
      class TestClass {
        @Cacheable(NAMESPACE, -5)
        method(): string {
          return 'value';
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestClass.prototype,
        'method',
      );

      expect(Reflect.getMetadata(CACHE_TTL_KEY, descriptor!.value)).toBe(-5);
    });

    it('should record an empty namespace string', () => {
      class TestClass {
        @Cacheable('')
        method(): string {
          return 'value';
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestClass.prototype,
        'method',
      );

      expect(
        Reflect.getMetadata(CACHE_NAMESPACE_KEY, descriptor!.value),
      ).toBe('');
      expect(
        Reflect.getMetadata(CACHE_TTL_KEY, descriptor!.value),
      ).toBeUndefined();
    });

    it('should return the original descriptor unchanged', () => {
      const originalDescriptor: PropertyDescriptor = {
        value: function originalMethod(): string {
          return 'value';
        },
        writable: true,
        enumerable: false,
        configurable: true,
      };

      const decorator = Cacheable(NAMESPACE, TTL);
      const result = decorator(
        {},
        'method',
        originalDescriptor,
      ) as PropertyDescriptor;

      expect(result).toBe(originalDescriptor);
    });

    it('should preserve the method behavior after decoration', () => {
      class TestClass {
        @Cacheable(NAMESPACE, TTL)
        method(): string {
          return 'value';
        }
      }

      const instance = new TestClass();

      expect(instance.method()).toBe('value');
    });
  });

  describe('metadata isolation between targets', () => {
    it('should not leak metadata between separately decorated classes', () => {
      @Cacheable('namespace-a', 10)
      class ClassA {}

      @Cacheable('namespace-b', 20)
      class ClassB {}

      expect(Reflect.getMetadata(CACHE_NAMESPACE_KEY, ClassA)).toBe(
        'namespace-a',
      );
      expect(Reflect.getMetadata(CACHE_TTL_KEY, ClassA)).toBe(10);
      expect(Reflect.getMetadata(CACHE_NAMESPACE_KEY, ClassB)).toBe(
        'namespace-b',
      );
      expect(Reflect.getMetadata(CACHE_TTL_KEY, ClassB)).toBe(20);
    });
  });
});