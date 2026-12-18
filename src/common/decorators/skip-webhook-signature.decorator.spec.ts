import { Reflector } from '@nestjs/core';
import {
  SkipWebhookSignature,
  SKIP_WEBHOOK_SIGNATURE_KEY,
} from './skip-webhook-signature.decorator';

describe('SkipWebhookSignature decorator', () => {
  describe('SKIP_WEBHOOK_SIGNATURE_KEY constant', () => {
    it('should equal "skipWebhookSignature"', () => {
      expect(SKIP_WEBHOOK_SIGNATURE_KEY).toBe('skipWebhookSignature');
    });
  });

  describe('decorator factory', () => {
    it('should return a valid decorator function', () => {
      const decorator = SkipWebhookSignature();
      expect(typeof decorator).toBe('function');
    });

    it('should not throw when applied to a handler', () => {
      class TestController {
        handler() {
          return 'ok';
        }
      }

      expect(() => {
        SkipWebhookSignature()(
          TestController.prototype,
          'handler',
          Object.getOwnPropertyDescriptor(TestController.prototype, 'handler')!,
        );
      }).not.toThrow();
    });

    it('should not throw when applied to a class', () => {
      expect(() => {
        @SkipWebhookSignature()
        class TestController {}
        return TestController;
      }).not.toThrow();
    });
  });

  describe('metadata on decorated handler', () => {
    it('should set the metadata key to true on the decorated handler', () => {
      class TestController {
        @SkipWebhookSignature()
        handler() {
          return 'ok';
        }
      }

      const metadata = Reflect.getMetadata(
        SKIP_WEBHOOK_SIGNATURE_KEY,
        TestController.prototype.handler,
      );

      expect(metadata).toBe(true);
    });

    it('should set the metadata key to true on the decorated method descriptor value', () => {
      class TestController {
        @SkipWebhookSignature()
        handler() {
          return 'ok';
        }
      }

      const descriptor = Object.getOwnPropertyDescriptor(
        TestController.prototype,
        'handler',
      );

      expect(descriptor).toBeDefined();
      expect(
        Reflect.getMetadata(SKIP_WEBHOOK_SIGNATURE_KEY, descriptor!.value),
      ).toBe(true);
    });
  });

  describe('metadata on decorated class', () => {
    it('should set the metadata key to true when applied to a class', () => {
      @SkipWebhookSignature()
      class TestController {}

      const metadata = Reflect.getMetadata(
        SKIP_WEBHOOK_SIGNATURE_KEY,
        TestController,
      );

      expect(metadata).toBe(true);
    });
  });

  describe('undecorated handler edge case', () => {
    it('should have undefined metadata for the key on an undecorated handler', () => {
      class TestController {
        handler() {
          return 'ok';
        }
      }

      const metadata = Reflect.getMetadata(
        SKIP_WEBHOOK_SIGNATURE_KEY,
        TestController.prototype.handler,
      );

      expect(metadata).toBeUndefined();
    });

    it('should have undefined metadata for the key on an undecorated class', () => {
      class TestController {}

      const metadata = Reflect.getMetadata(
        SKIP_WEBHOOK_SIGNATURE_KEY,
        TestController,
      );

      expect(metadata).toBeUndefined();
    });
  });

  describe('simulated guard/middleware using Reflector', () => {
    let reflector: Reflector;

    beforeEach(() => {
      reflector = new Reflector();
    });

    it('should return true for a decorated handler route', () => {
      class TestController {
        @SkipWebhookSignature()
        handler() {
          return 'ok';
        }
      }

      const result = reflector.getAllAndOverride<boolean>(
        SKIP_WEBHOOK_SIGNATURE_KEY,
        [TestController.prototype.handler, TestController],
      );

      expect(result).toBe(true);
    });

    it('should return true for a decorated class route', () => {
      @SkipWebhookSignature()
      class TestController {
        handler() {
          return 'ok';
        }
      }

      const result = reflector.getAllAndOverride<boolean>(
        SKIP_WEBHOOK_SIGNATURE_KEY,
        [TestController.prototype.handler, TestController],
      );

      expect(result).toBe(true);
    });

    it('should return undefined for an undecorated route', () => {
      class TestController {
        handler() {
          return 'ok';
        }
      }

      const result = reflector.getAllAndOverride<boolean>(
        SKIP_WEBHOOK_SIGNATURE_KEY,
        [TestController.prototype.handler, TestController],
      );

      expect(result).toBeUndefined();
    });

    it('should deterministically bypass signature verification only for decorated routes', () => {
      @SkipWebhookSignature()
      class DecoratedController {
        handler() {
          return 'ok';
        }
      }

      class UndecoratedController {
        handler() {
          return 'ok';
        }
      }

      const shouldSkip = (target: object, handler: Function): boolean =>
        reflector.getAllAndOverride<boolean>(SKIP_WEBHOOK_SIGNATURE_KEY, [
          handler,
          target,
        ]) === true;

      expect(
        shouldSkip(
          DecoratedController,
          DecoratedController.prototype.handler,
        ),
      ).toBe(true);
      expect(
        shouldSkip(
          UndecoratedController,
          UndecoratedController.prototype.handler,
        ),
      ).toBe(false);
    });
  });
});