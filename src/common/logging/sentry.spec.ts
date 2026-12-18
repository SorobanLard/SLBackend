import * as Sentry from '@sentry/node';
import * as fs from 'fs';
import * as path from 'path';

import { initializeSentry, scrubSentryEvent } from './sentry';

jest.mock('@sentry/node', () => ({
  init: jest.fn(),
}));

jest.mock('fs', () => ({
  existsSync: jest.fn(),
  readFileSync: jest.fn(),
}));

jest.mock('path', () => ({
  join: jest.fn((...args: string[]) => args.join('/')),
}));

const mockedSentryInit = Sentry.init as jest.Mock;
const mockedExistsSync = fs.existsSync as jest.Mock;
const mockedReadFileSync = fs.readFileSync as jest.Mock;

describe('sentry logging integration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.SENTRY_DSN;
    delete process.env.SENTRY_ENVIRONMENT;
    delete process.env.NODE_ENV;
    delete process.env.npm_package_version;
    mockedExistsSync.mockReturnValue(false);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('initializeSentry', () => {
    it('does nothing when SENTRY_DSN is unset', () => {
      initializeSentry();

      expect(mockedSentryInit).not.toHaveBeenCalled();
    });

    it('does nothing when SENTRY_DSN is an empty string', () => {
      process.env.SENTRY_DSN = '';

      initializeSentry();

      expect(mockedSentryInit).not.toHaveBeenCalled();
    });

    it('calls Sentry.init with the DSN and a beforeSend handler when SENTRY_DSN is set', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';

      initializeSentry();

      expect(mockedSentryInit).toHaveBeenCalledTimes(1);
      const options = mockedSentryInit.mock.calls[0][0];
      expect(options.dsn).toBe('https://example@sentry.io/123');
      expect(typeof options.beforeSend).toBe('function');
    });

    it('uses SENTRY_ENVIRONMENT when set', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';
      process.env.SENTRY_ENVIRONMENT = 'staging';
      process.env.NODE_ENV = 'production';

      initializeSentry();

      const options = mockedSentryInit.mock.calls[0][0];
      expect(options.environment).toBe('staging');
    });

    it('falls back to NODE_ENV when SENTRY_ENVIRONMENT is unset', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';
      process.env.NODE_ENV = 'production';

      initializeSentry();

      const options = mockedSentryInit.mock.calls[0][0];
      expect(options.environment).toBe('production');
    });

    it('falls back to development when neither SENTRY_ENVIRONMENT nor NODE_ENV is set', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';

      initializeSentry();

      const options = mockedSentryInit.mock.calls[0][0];
      expect(options.environment).toBe('development');
    });

    it('resolves release from package.json when available', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';
      mockedExistsSync.mockReturnValue(true);
      mockedReadFileSync.mockReturnValue(JSON.stringify({ version: '1.2.3' }));

      initializeSentry();

      const options = mockedSentryInit.mock.calls[0][0];
      expect(options.release).toBe('1.2.3');
    });

    it('falls back to npm_package_version when package.json is unavailable', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';
      process.env.npm_package_version = '4.5.6';
      mockedExistsSync.mockReturnValue(false);

      initializeSentry();

      const options = mockedSentryInit.mock.calls[0][0];
      expect(options.release).toBe('4.5.6');
    });

    it('handles malformed package.json gracefully', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';
      process.env.npm_package_version = '7.8.9';
      mockedExistsSync.mockReturnValue(true);
      mockedReadFileSync.mockReturnValue('not-json');

      expect(() => initializeSentry()).not.toThrow();
      const options = mockedSentryInit.mock.calls[0][0];
      expect(options.release).toBe('7.8.9');
    });

    it('beforeSend scrubs sensitive data from the event', () => {
      process.env.SENTRY_DSN = 'https://example@sentry.io/123';

      initializeSentry();

      const options = mockedSentryInit.mock.calls[0][0];
      const event = {
        request: {
          url: 'https://api.example.com/users?token=abc#frag',
          query_string: 'token=abc',
          headers: {
            authorization: 'Bearer abc',
            cookie: 'session=xyz',
            'user-agent': 'jest',
          },
        },
        extra: {
          password: 'p@ss',
          nested: { apiKey: 'key', safe: 'value' },
        },
      };

      const result = options.beforeSend(event);

      expect(result.request.url).toBe('https://api.example.com/users');
      expect(result.request.query_string).toBeUndefined();
      expect(result.request.headers.authorization).toBe('[Filtered]');
      expect(result.request.headers.cookie).toBe('[Filtered]');
      expect(result.request.headers['user-agent']).toBe('jest');
      expect(result.extra.password).toBe('[Filtered]');
      expect(result.extra.nested.apiKey).toBe('[Filtered]');
      expect(result.extra.nested.safe).toBe('value');
    });
  });

  describe('scrubSentryEvent', () => {
    it('redacts sensitive keys to [Filtered]', () => {
      const event = {
        extra: {
          authorization: 'Bearer abc',
          cookie: 'session=xyz',
          password: 'secret-password',
          secret: 'my-secret',
          token: 'my-token',
          apiKey: 'my-api-key',
          otp: '123456',
          email: 'user@example.com',
          phone: '+1234567890',
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.extra).toEqual({
        authorization: '[Filtered]',
        cookie: '[Filtered]',
        password: '[Filtered]',
        secret: '[Filtered]',
        token: '[Filtered]',
        apiKey: '[Filtered]',
        otp: '[Filtered]',
        email: '[Filtered]',
        phone: '[Filtered]',
      });
    });

    it('redacts sensitive keys case-insensitively', () => {
      const event = {
        extra: {
          Authorization: 'Bearer abc',
          PASSWORD: 'secret',
          ApiKey: 'key',
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.extra).toEqual({
        Authorization: '[Filtered]',
        PASSWORD: '[Filtered]',
        ApiKey: '[Filtered]',
      });
    });

    it('removes query_string from request', () => {
      const event = {
        request: {
          url: 'https://api.example.com/users',
          query_string: 'token=abc&page=1',
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.request.query_string).toBeUndefined();
      expect(result.request.url).toBe('https://api.example.com/users');
    });

    it('strips query and hash from url', () => {
      const event = {
        request: {
          url: 'https://api.example.com/users?token=abc&page=1#section',
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.request.url).toBe('https://api.example.com/users');
    });

    it('recursively scrubs nested objects', () => {
      const event = {
        extra: {
          level1: {
            level2: {
              level3: {
                password: 'deep-secret',
                token: 'deep-token',
                safe: 'keep-me',
              },
            },
          },
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.extra.level1.level2.level3).toEqual({
        password: '[Filtered]',
        token: '[Filtered]',
        safe: 'keep-me',
      });
    });

    it('recursively scrubs objects inside arrays', () => {
      const event = {
        extra: {
          users: [
            { email: 'a@example.com', name: 'Alice' },
            { phone: '+123', name: 'Bob' },
          ],
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.extra.users).toEqual([
        { email: '[Filtered]', name: 'Alice' },
        { phone: '[Filtered]', name: 'Bob' },
      ]);
    });

    it('handles nested arrays', () => {
      const event = {
        extra: {
          matrix: [[{ token: 'abc' }], [{ safe: 'value' }]],
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.extra.matrix).toEqual([
        [{ token: '[Filtered]' }],
        [{ safe: 'value' }],
      ]);
    });

    it('handles null and undefined values', () => {
      const event = {
        extra: {
          password: null,
          token: undefined,
          safe: null,
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.extra.password).toBe('[Filtered]');
      expect(result.extra.token).toBe('[Filtered]');
      expect(result.extra.safe).toBeNull();
    });

    it('handles empty objects', () => {
      const event = {
        extra: {},
      };

      const result = scrubSentryEvent(event);

      expect(result.extra).toEqual({});
    });

    it('preserves non-object primitives', () => {
      const event = {
        extra: {
          count: 42,
          flag: true,
          label: 'hello',
          nothing: null,
        },
      };

      const result = scrubSentryEvent(event);

      expect(result.extra).toEqual({
        count: 42,
        flag: true,
        label: 'hello',
        nothing: null,
      });
    });

    it('handles events without request or extra', () => {
      const event = { message: 'something happened' };

      const result = scrubSentryEvent(event);

      expect(result).toEqual({ message: 'something happened' });
    });

    it('handles null or undefined event gracefully', () => {
      expect(scrubSentryEvent(null as any)).toBeNull();
      expect(scrubSentryEvent(undefined as any)).toBeUndefined();
    });

    it('does not mutate the original event', () => {
      const event = {
        request: {
          url: 'https://api.example.com/users?token=abc',
          query_string: 'token=abc',
        },
        extra: {
          password: 'secret',
        },
      };

      scrubSentryEvent(event);

      expect(event.request.url).toBe('https://api.example.com/users?token=abc');
      expect(event.request.query_string).toBe('token=abc');
      expect(event.extra.password).toBe('secret');
    });
  });
});