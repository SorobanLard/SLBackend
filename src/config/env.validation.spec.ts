import { validateEnv, DEFAULTS } from './env.validation';

const VALID_STELLAR_ADDRESS = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

function buildValidEnv(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    JWT_SECRET: 'a-very-long-jwt-secret-value',
    JWT_REFRESH_SECRET: 'a-very-long-jwt-refresh-secret',
    DATABASE_URL: 'postgres://user:password@localhost:5432/db',
    STELLAR_RPC_URL: 'https://rpc.stellar.org',
    STELLAR_HORIZON_URL: 'https://horizon.stellar.org',
    ADMIN_STELLAR_ADDRESS: VALID_STELLAR_ADDRESS,
    WEBHOOK_SECRET: 'a-very-long-webhook-secret',
    ...overrides,
  };
}

describe('validateEnv', () => {
  describe('success path', () => {
    it('returns the merged config with DEFAULTS applied and provided values preserved', () => {
      const env = buildValidEnv();

      const result = validateEnv(env);

      expect(result).toEqual({
        ...DEFAULTS,
        ...env,
      });
    });

    it('preserves all provided required values', () => {
      const env = buildValidEnv();

      const result = validateEnv(env);

      expect(result.JWT_SECRET).toBe(env.JWT_SECRET);
      expect(result.JWT_REFRESH_SECRET).toBe(env.JWT_REFRESH_SECRET);
      expect(result.DATABASE_URL).toBe(env.DATABASE_URL);
      expect(result.STELLAR_RPC_URL).toBe(env.STELLAR_RPC_URL);
      expect(result.STELLAR_HORIZON_URL).toBe(env.STELLAR_HORIZON_URL);
      expect(result.ADMIN_STELLAR_ADDRESS).toBe(env.ADMIN_STELLAR_ADDRESS);
      expect(result.WEBHOOK_SECRET).toBe(env.WEBHOOK_SECRET);
    });

    it('applies DEFAULTS for optional values that are undefined', () => {
      const env = buildValidEnv({
        PORT: undefined,
        NODE_ENV: undefined,
        LOG_LEVEL: undefined,
      });

      const result = validateEnv(env);

      expect(result.PORT).toBe(DEFAULTS.PORT);
      expect(result.NODE_ENV).toBe(DEFAULTS.NODE_ENV);
      expect(result.LOG_LEVEL).toBe(DEFAULTS.LOG_LEVEL);
    });

    it('allows explicit overrides of defaulted variables', () => {
      const env = buildValidEnv({
        PORT: '8080',
        NODE_ENV: 'production',
        LOG_LEVEL: 'debug',
      });

      const result = validateEnv(env);

      expect(result.PORT).toBe(8080);
      expect(result.NODE_ENV).toBe('production');
      expect(result.LOG_LEVEL).toBe('debug');
    });

    it('coerces numeric string values to numbers', () => {
      const env = buildValidEnv({
        PORT: '3000',
        RATE_LIMIT_MAX: '100',
        RATE_LIMIT_WINDOW_MS: '60000',
      });

      const result = validateEnv(env);

      expect(result.PORT).toBe(3000);
      expect(result.RATE_LIMIT_MAX).toBe(100);
      expect(result.RATE_LIMIT_WINDOW_MS).toBe(60000);
    });
  });

  describe('invalid input', () => {
    it('throws when required variables are missing', () => {
      const env = buildValidEnv();
      delete env.JWT_SECRET;
      delete env.DATABASE_URL;

      expect(() => validateEnv(env)).toThrow(/JWT_SECRET/);
      expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
    });

    it('throws when JWT secrets are shorter than 16 characters', () => {
      const env = buildValidEnv({
        JWT_SECRET: 'short',
        JWT_REFRESH_SECRET: 'also-short',
      });

      expect(() => validateEnv(env)).toThrow(/JWT_SECRET/);
      expect(() => validateEnv(env)).toThrow(/JWT_REFRESH_SECRET/);
    });

    it('throws when URLs are malformed', () => {
      const env = buildValidEnv({
        DATABASE_URL: 'not-a-url',
        STELLAR_RPC_URL: 'not-a-url',
        STELLAR_HORIZON_URL: 'not-a-url',
      });

      expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
      expect(() => validateEnv(env)).toThrow(/STELLAR_RPC_URL/);
      expect(() => validateEnv(env)).toThrow(/STELLAR_HORIZON_URL/);
    });

    it('throws when PORT or limit fields are non-numeric', () => {
      const env = buildValidEnv({
        PORT: 'abc',
        RATE_LIMIT_MAX: 'not-a-number',
        RATE_LIMIT_WINDOW_MS: 'not-a-number',
      });

      expect(() => validateEnv(env)).toThrow(/PORT/);
      expect(() => validateEnv(env)).toThrow(/RATE_LIMIT_MAX/);
      expect(() => validateEnv(env)).toThrow(/RATE_LIMIT_WINDOW_MS/);
    });

    it('throws when NODE_ENV or LOG_LEVEL enums are invalid', () => {
      const env = buildValidEnv({
        NODE_ENV: 'staging',
        LOG_LEVEL: 'verbose',
      });

      expect(() => validateEnv(env)).toThrow(/NODE_ENV/);
      expect(() => validateEnv(env)).toThrow(/LOG_LEVEL/);
    });

    it('throws when the Stellar address is invalid', () => {
      const env = buildValidEnv({
        ADMIN_STELLAR_ADDRESS: 'invalid-stellar-address',
      });

      expect(() => validateEnv(env)).toThrow(/ADMIN_STELLAR_ADDRESS/);
    });

    it('lists every offending property deterministically in the error message', () => {
      const env = buildValidEnv({
        JWT_SECRET: 'short',
        JWT_REFRESH_SECRET: 'short',
        DATABASE_URL: 'not-a-url',
        STELLAR_RPC_URL: 'not-a-url',
        STELLAR_HORIZON_URL: 'not-a-url',
        ADMIN_STELLAR_ADDRESS: 'invalid',
        WEBHOOK_SECRET: 'short',
        PORT: 'abc',
        NODE_ENV: 'staging',
        LOG_LEVEL: 'verbose',
      });

      let message = '';
      try {
        validateEnv(env);
      } catch (error) {
        message = (error as Error).message;
      }

      const offendingProperties = [
        'JWT_SECRET',
        'JWT_REFRESH_SECRET',
        'DATABASE_URL',
        'STELLAR_RPC_URL',
        'STELLAR_HORIZON_URL',
        'ADMIN_STELLAR_ADDRESS',
        'WEBHOOK_SECRET',
        'PORT',
        'NODE_ENV',
        'LOG_LEVEL',
      ];

      for (const property of offendingProperties) {
        expect(message).toContain(property);
      }

      // Deterministic: repeated calls produce the same message
      let secondMessage = '';
      try {
        validateEnv(env);
      } catch (error) {
        secondMessage = (error as Error).message;
      }
      expect(secondMessage).toBe(message);
    });
  });

  describe('edge cases', () => {
    it('treats empty strings for required variables as invalid', () => {
      const env = buildValidEnv({
        JWT_SECRET: '',
        DATABASE_URL: '',
        WEBHOOK_SECRET: '',
      });

      expect(() => validateEnv(env)).toThrow(/JWT_SECRET/);
      expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
      expect(() => validateEnv(env)).toThrow(/WEBHOOK_SECRET/);
    });

    it('handles undefined optional values by falling back to defaults', () => {
      const env = buildValidEnv({
        PORT: undefined,
        RATE_LIMIT_MAX: undefined,
        RATE_LIMIT_WINDOW_MS: undefined,
      });

      const result = validateEnv(env);

      expect(result.PORT).toBe(DEFAULTS.PORT);
      expect(result.RATE_LIMIT_MAX).toBe(DEFAULTS.RATE_LIMIT_MAX);
      expect(result.RATE_LIMIT_WINDOW_MS).toBe(DEFAULTS.RATE_LIMIT_WINDOW_MS);
    });

    it('accepts secrets exactly 16 characters long', () => {
      const env = buildValidEnv({
        JWT_SECRET: '1234567890abcdef',
        JWT_REFRESH_SECRET: 'fedcba0987654321',
      });

      const result = validateEnv(env);

      expect(result.JWT_SECRET).toBe('1234567890abcdef');
      expect(result.JWT_REFRESH_SECRET).toBe('fedcba0987654321');
    });

    it('rejects secrets 15 characters long', () => {
      const env = buildValidEnv({
        JWT_SECRET: '1234567890abcde',
      });

      expect(() => validateEnv(env)).toThrow(/JWT_SECRET/);
    });

    it('rejects a Stellar address with an invalid checksum', () => {
      const env = buildValidEnv({
        ADMIN_STELLAR_ADDRESS: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      });

      expect(() => validateEnv(env)).toThrow(/ADMIN_STELLAR_ADDRESS/);
    });

    it('does not mutate the input environment object', () => {
      const env = buildValidEnv();
      const snapshot = { ...env };

      validateEnv(env);

      expect(env).toEqual(snapshot);
    });
  });
});