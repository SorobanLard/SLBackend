import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { CronMonitorScheduler } from './cron-monitor.scheduler';
import { CronMonitorService } from './cron-monitor.service';

describe('CronMonitorScheduler', () => {
  let scheduler: CronMonitorScheduler;
  let cronMonitorService: jest.Mocked<CronMonitorService>;
  let configService: jest.Mocked<ConfigService>;
  let loggerWarnSpy: jest.SpyInstance;
  let loggerLogSpy: jest.SpyInstance;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(async () => {
    cronMonitorService = {
      markStaleRunsFailed: jest.fn(),
      purgeOldRuns: jest.fn(),
      run: jest.fn(),
    } as unknown as jest.Mocked<CronMonitorService>;

    configService = {
      get: jest.fn(),
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CronMonitorScheduler,
        { provide: CronMonitorService, useValue: cronMonitorService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    scheduler = module.get<CronMonitorScheduler>(CronMonitorScheduler);

    loggerWarnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    loggerLogSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('cleanupStaleRuns', () => {
    it('reads CRON_STALE_THRESHOLD_MINUTES and calls markStaleRunsFailed with the threshold', async () => {
      configService.get.mockReturnValue(45);
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(configService.get).toHaveBeenCalledWith('CRON_STALE_THRESHOLD_MINUTES');
      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledTimes(1);
      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledWith(45);
    });

    it('defaults the threshold to 30 when config is undefined', async () => {
      configService.get.mockReturnValue(undefined);
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledWith(30);
    });

    it('defaults the threshold to 30 when config is null', async () => {
      configService.get.mockReturnValue(null);
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledWith(30);
    });

    it('defaults the threshold to 30 when config is an empty string', async () => {
      configService.get.mockReturnValue('');
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledWith(30);
    });

    it('defaults the threshold to 30 when config is a non-numeric string', async () => {
      configService.get.mockReturnValue('not-a-number');
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledWith(30);
    });

    it('parses numeric string config values', async () => {
      configService.get.mockReturnValue('60');
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledWith(60);
    });

    it('defaults the threshold to 30 when config is NaN', async () => {
      configService.get.mockReturnValue(NaN);
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledWith(30);
    });

    it('logs a warning when marked runs are greater than zero', async () => {
      configService.get.mockReturnValue(30);
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(3);

      await scheduler.cleanupStaleRuns();

      expect(loggerWarnSpy).toHaveBeenCalledTimes(1);
      expect(loggerWarnSpy).toHaveBeenCalledWith(expect.stringContaining('3'));
    });

    it('does not log a warning when marked runs are zero', async () => {
      configService.get.mockReturnValue(30);
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();

      expect(loggerWarnSpy).not.toHaveBeenCalled();
    });

    it('propagates dependency failures from markStaleRunsFailed', async () => {
      configService.get.mockReturnValue(30);
      const error = new Error('database unavailable');
      cronMonitorService.markStaleRunsFailed.mockRejectedValue(error);

      await expect(scheduler.cleanupStaleRuns()).rejects.toThrow('database unavailable');
      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledTimes(1);
    });

    it('propagates config service failures', async () => {
      const error = new Error('config failure');
      configService.get.mockImplementation(() => {
        throw error;
      });

      await expect(scheduler.cleanupStaleRuns()).rejects.toThrow('config failure');
      expect(cronMonitorService.markStaleRunsFailed).not.toHaveBeenCalled();
    });

    it('is idempotent across repeated invocations with no marked runs', async () => {
      configService.get.mockReturnValue(30);
      cronMonitorService.markStaleRunsFailed.mockResolvedValue(0);

      await scheduler.cleanupStaleRuns();
      await scheduler.cleanupStaleRuns();

      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenCalledTimes(2);
      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenNthCalledWith(1, 30);
      expect(cronMonitorService.markStaleRunsFailed).toHaveBeenNthCalledWith(2, 30);
      expect(loggerWarnSpy).not.toHaveBeenCalled();
    });

    it('does not duplicate warning side effects when repeated invocations mark zero runs', async () => {
      configService.get.mockReturnValue(30);
      cronMonitorService.markStaleRunsFailed.mockResolvedValueOnce(2).mockResolvedValueOnce(0);

      await scheduler.cleanupStaleRuns();
      await scheduler.cleanupStaleRuns();

      expect(loggerWarnSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('purgeHistory', () => {
    it('reads CRON_RUN_RETENTION_DAYS and wraps purgeOldRuns in cronMonitor.run', async () => {
      configService.get.mockReturnValue(120);
      cronMonitorService.purgeOldRuns.mockResolvedValue(5);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(configService.get).toHaveBeenCalledWith('CRON_RUN_RETENTION_DAYS');
      expect(cronMonitorService.run).toHaveBeenCalledTimes(1);
      expect(cronMonitorService.run).toHaveBeenCalledWith(
        'cron-monitor-purge',
        expect.any(Function),
      );
      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledTimes(1);
      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledWith(120);
    });

    it('defaults retention days to 90 when config is undefined', async () => {
      configService.get.mockReturnValue(undefined);
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledWith(90);
    });

    it('defaults retention days to 90 when config is null', async () => {
      configService.get.mockReturnValue(null);
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledWith(90);
    });

    it('defaults retention days to 90 when config is an empty string', async () => {
      configService.get.mockReturnValue('');
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledWith(90);
    });

    it('defaults retention days to 90 when config is a non-numeric string', async () => {
      configService.get.mockReturnValue('abc');
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledWith(90);
    });

    it('parses numeric string retention config values', async () => {
      configService.get.mockReturnValue('30');
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledWith(30);
    });

    it('defaults retention days to 90 when config is NaN', async () => {
      configService.get.mockReturnValue(NaN);
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledWith(90);
    });

    it('logs the deleted count', async () => {
      configService.get.mockReturnValue(90);
      cronMonitorService.purgeOldRuns.mockResolvedValue(7);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(loggerLogSpy).toHaveBeenCalledWith(expect.stringContaining('7'));
    });

    it('propagates errors from purgeOldRuns', async () => {
      configService.get.mockReturnValue(90);
      const error = new Error('purge failed');
      cronMonitorService.purgeOldRuns.mockRejectedValue(error);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await expect(scheduler.purgeHistory()).rejects.toThrow('purge failed');
      expect(cronMonitorService.run).toHaveBeenCalledTimes(1);
    });

    it('propagates errors from cronMonitor.run', async () => {
      configService.get.mockReturnValue(90);
      const error = new Error('monitor run failed');
      cronMonitorService.run.mockRejectedValue(error);

      await expect(scheduler.purgeHistory()).rejects.toThrow('monitor run failed');
      expect(cronMonitorService.purgeOldRuns).not.toHaveBeenCalled();
    });

    it('propagates config service failures', async () => {
      const error = new Error('config failure');
      configService.get.mockImplementation(() => {
        throw error;
      });

      await expect(scheduler.purgeHistory()).rejects.toThrow('config failure');
      expect(cronMonitorService.run).not.toHaveBeenCalled();
    });

    it('is idempotent across repeated invocations with zero deleted runs', async () => {
      configService.get.mockReturnValue(90);
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();
      await scheduler.purgeHistory();

      expect(cronMonitorService.run).toHaveBeenCalledTimes(2);
      expect(cronMonitorService.run).toHaveBeenNthCalledWith(
        1,
        'cron-monitor-purge',
        expect.any(Function),
      );
      expect(cronMonitorService.run).toHaveBeenNthCalledWith(
        2,
        'cron-monitor-purge',
        expect.any(Function),
      );
      expect(cronMonitorService.purgeOldRuns).toHaveBeenCalledTimes(2);
      expect(cronMonitorService.purgeOldRuns).toHaveBeenNthCalledWith(1, 90);
      expect(cronMonitorService.purgeOldRuns).toHaveBeenNthCalledWith(2, 90);
    });

    it('does not log a deleted count when purgeOldRuns returns zero', async () => {
      configService.get.mockReturnValue(90);
      cronMonitorService.purgeOldRuns.mockResolvedValue(0);
      cronMonitorService.run.mockImplementation(async (_name: string, fn: () => Promise<number>) => fn());

      await scheduler.purgeHistory();

      expect(loggerLogSpy).not.toHaveBeenCalled();
    });
  });
});