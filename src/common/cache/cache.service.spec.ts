import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Test, TestingModule } from "@nestjs/testing";
import { CacheService } from "./cache.service";

jest.mock("ioredis", () => ({
  default: jest.fn(),
}));

const RedisMock = require("ioredis").default as jest.Mock;

type RedisMockInstance = {
  on: jest.Mock;
  ping: jest.Mock;
  get: jest.Mock;
  set: jest.Mock;
  del: jest.Mock;
  scan: jest.Mock;
  quit: jest.Mock;
};

describe("CacheService", () => {
  let service: CacheService;
  let redis: RedisMockInstance;
  let configGet: jest.Mock;

  const buildService = async (
    configValues: Record<string, unknown> = {},
  ): Promise<CacheService> => {
    configGet.mockImplementation((key: string, defaultValue?: unknown) =>
      key in configValues ? configValues[key] : defaultValue,
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CacheService,
        { provide: ConfigService, useValue: { get: configGet } },
      ],
    }).compile();

    return module.get<CacheService>(CacheService);
  };

  beforeEach(() => {
    jest.clearAllMocks();
    redis = {
      on: jest.fn(),
      ping: jest.fn().mockResolvedValue("PONG"),
      get: jest.fn(),
      set: jest.fn().mockResolvedValue("OK"),
      del: jest.fn().mockResolvedValue(1),
      scan: jest.fn().mockResolvedValue(["0", []]),
      quit: jest.fn().mockResolvedValue("OK"),
    };
    RedisMock.mockImplementation(() => redis);
    configGet = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("constructor", () => {
    it("uses REDIS_URL when configured", async () => {
      await buildService({
        REDIS_URL: "redis://cache.example:6380",
        CACHE_TTL_SECONDS: 120,
      });

      expect(RedisMock).toHaveBeenCalledWith("redis://cache.example:6380", {
        lazyConnect: false,
        maxRetriesPerRequest: 2,
      });
      expect(redis.on).toHaveBeenCalledWith("error", expect.any(Function));
    });

    it("uses host configuration and defaults for omitted cache settings", async () => {
      await buildService({
        REDIS_HOST: "redis.internal",
        REDIS_PORT: 6381,
        REDIS_PASSWORD: "secret",
      });

      expect(RedisMock).toHaveBeenCalledWith({
        host: "redis.internal",
        port: 6381,
        password: "secret",
        maxRetriesPerRequest: 2,
      });
    });

    it("logs Redis connection errors", async () => {
      const warnSpy = jest
        .spyOn(Logger.prototype, "warn")
        .mockImplementation(() => undefined);
      await buildService();

      const errorHandler = redis.on.mock.calls.find(
        ([event]) => event === "error",
      )[1] as (error: Error) => void;
      errorHandler(new Error("connection refused"));

      expect(warnSpy).toHaveBeenCalledWith(
        "Redis connection error: connection refused",
      );
    });
  });

  describe("buildKey", () => {
    it("creates a deterministic key and excludes empty params", async () => {
      service = await buildService();

      expect(
        service.buildKey("courses", {
          page: 2,
          search: "typescript",
          ignoredUndefined: undefined,
          ignoredNull: null,
          ignoredEmpty: "",
        }),
      ).toBe("cache:courses:page=2&search=typescript");
    });

    it("returns a namespace-only key when no params are usable", async () => {
      service = await buildService();

      expect(
        service.buildKey("courses", {
          empty: "",
          missing: undefined,
          nullValue: null,
        }),
      ).toBe("cache:courses");
    });

    it("uses an empty params object when omitted", async () => {
      service = await buildService();

      expect(service.buildKey("courses")).toBe("cache:courses");
    });
  });

  describe("get", () => {
    it("returns parsed cached values and records hits", async () => {
      service = await buildService();
      redis.get.mockResolvedValue(JSON.stringify({ id: 7 }));

      await expect(service.get<{ id: number }>("cache:user")).resolves.toEqual({
        id: 7,
      });
      expect(service.getStats()).toEqual({
        hits: 1,
        misses: 0,
        hitRate: 1,
      });
    });

    it("records misses when the key does not exist", async () => {
      service = await buildService();
      redis.get.mockResolvedValue(null);

      await expect(service.get("cache:user")).resolves.toBeNull();
      expect(service.getStats()).toEqual({
        hits: 0,
        misses: 1,
        hitRate: 0,
      });
    });

    it("treats invalid JSON as a cache miss and logs the read failure", async () => {
      const warnSpy = jest
        .spyOn(Logger.prototype, "warn")
        .mockImplementation(() => undefined);
      service = await buildService();
      redis.get.mockResolvedValue("{invalid");

      await expect(service.get("cache:user")).resolves.toBeNull();
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Cache read failed for "cache:user":'),
      );
      expect(service.getStats()).toEqual({
        hits: 1,
        misses: 1,
        hitRate: 0.5,
      });
    });

    it("handles Redis read errors as misses", async () => {
      service = await buildService();
      redis.get.mockRejectedValue(new Error("Redis unavailable"));

      await expect(service.get("cache:user")).resolves.toBeNull();
      expect(service.getStats().misses).toBe(1);
    });
  });

  describe("set", () => {
    it("serializes values and uses the configured default TTL", async () => {
      service = await buildService({ CACHE_TTL_SECONDS: 120 });

      await service.set("cache:user", { id: 7 });

      expect(redis.set).toHaveBeenCalledWith(
        "cache:user",
        '{"id":7}',
        "EX",
        120,
      );
    });

    it("uses an explicit TTL when supplied", async () => {
      service = await buildService();

      await service.set("cache:user", ["a"], 30);

      expect(redis.set).toHaveBeenCalledWith("cache:user", '["a"]', "EX", 30);
    });

    it("logs write failures without rejecting", async () => {
      const warnSpy = jest
        .spyOn(Logger.prototype, "warn")
        .mockImplementation(() => undefined);
      service = await buildService();
      redis.set.mockRejectedValue(new Error("write failed"));

      await expect(
        service.set("cache:user", { id: 7 }),
      ).resolves.toBeUndefined();
      expect(warnSpy).toHaveBeenCalledWith(
        'Cache write failed for "cache:user": write failed',
      );
    });
  });

  describe("deletion and invalidation", () => {
    it("deletes a key and ignores Redis errors", async () => {
      service = await buildService();
      redis.del.mockRejectedValue(new Error("delete failed"));

      await expect(service.del("cache:user")).resolves.toBeUndefined();
    });

    it("invalidates all namespace keys across scan pages", async () => {
      service = await buildService();
      redis.scan
        .mockResolvedValueOnce(["17", ["cache:courses:1"]])
        .mockResolvedValueOnce(["0", ["cache:courses:2", "cache:courses:3"]]);

      await service.invalidateNamespace("courses");

      expect(redis.scan).toHaveBeenNthCalledWith(
        1,
        "0",
        "MATCH",
        "cache:courses*",
        "COUNT",
        100,
      );
      expect(redis.scan).toHaveBeenNthCalledWith(
        2,
        "17",
        "MATCH",
        "cache:courses*",
        "COUNT",
        100,
      );
      expect(redis.del).toHaveBeenNthCalledWith(1, "cache:courses:1");
      expect(redis.del).toHaveBeenNthCalledWith(
        2,
        "cache:courses:2",
        "cache:courses:3",
      );
    });

    it("logs invalidation failures without rejecting", async () => {
      const warnSpy = jest
        .spyOn(Logger.prototype, "warn")
        .mockImplementation(() => undefined);
      service = await buildService();
      redis.scan.mockRejectedValue(new Error("scan failed"));

      await expect(
        service.invalidateNamespace("courses"),
      ).resolves.toBeUndefined();
      expect(warnSpy).toHaveBeenCalledWith(
        'Cache invalidation failed for namespace "courses": scan failed',
      );
    });
  });

  describe("health and lifecycle", () => {
    it("reports a zero hit rate before cache activity", async () => {
      service = await buildService();

      expect(service.getStats()).toEqual({
        hits: 0,
        misses: 0,
        hitRate: 0,
      });
    });

    it("returns Redis ping round-trip time", async () => {
      service = await buildService();
      jest.spyOn(Date, "now").mockReturnValueOnce(100).mockReturnValueOnce(145);

      await expect(service.ping()).resolves.toBe(45);
      expect(redis.ping).toHaveBeenCalledTimes(1);
    });

    it("closes the Redis connection on module destroy", async () => {
      service = await buildService();

      await service.onModuleDestroy();

      expect(redis.quit).toHaveBeenCalledTimes(1);
    });

    it("ignores Redis close failures", async () => {
      service = await buildService();
      redis.quit.mockRejectedValue(new Error("close failed"));

      await expect(service.onModuleDestroy()).resolves.toBeUndefined();
    });
  });
});
