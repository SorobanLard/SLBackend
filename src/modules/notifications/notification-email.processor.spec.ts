import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Job } from 'bullmq';
import { MailService } from '../mail/mail.service';
import {
  NOTIFICATION_EMAIL_JOB_OPTIONS,
  NotificationEmailJobData,
  NotificationEmailProcessor,
} from './notification-email.processor';

describe('NotificationEmailProcessor', () => {
  let processor: NotificationEmailProcessor;
  let mailService: { sendTemplateEmail: jest.Mock };

  const buildJob = (
    data: Partial<NotificationEmailJobData> = {},
    overrides: Record<string, unknown> = {},
  ): Job<NotificationEmailJobData> =>
    ({
      id: 'job-1',
      data,
      attemptsMade: 0,
      opts: { attempts: 5 },
      ...overrides,
    }) as unknown as Job<NotificationEmailJobData>;

  beforeEach(async () => {
    mailService = { sendTemplateEmail: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationEmailProcessor,
        { provide: MailService, useValue: mailService },
      ],
    }).compile();

    processor = module.get<NotificationEmailProcessor>(NotificationEmailProcessor);

    jest.clearAllMocks();

    jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });


  describe('process()', () => {
    it('sends the template email with the job payload', async () => {
      const data = {
        to: 'user@example.com',
        subject: 'Course approved',
        template: 'course-approved',
        context: { courseTitle: 'Professional Tailoring' },
      };
      mailService.sendTemplateEmail.mockResolvedValue(undefined);

      await processor.process(buildJob(data));

      expect(mailService.sendTemplateEmail).toHaveBeenCalledTimes(1);
      expect(mailService.sendTemplateEmail).toHaveBeenCalledWith(data);
    });

    it('passes an undefined context when the job carries none', async () => {
      mailService.sendTemplateEmail.mockResolvedValue(undefined);

      await processor.process(
        buildJob({
          to: 'user@example.com',
          subject: 'Course approved',
          template: 'course-approved',
        }),
      );

      expect(mailService.sendTemplateEmail).toHaveBeenCalledWith({
        to: 'user@example.com',
        subject: 'Course approved',
        template: 'course-approved',
        context: undefined,
      });
    });

    it('propagates mail delivery failures so the job can be retried', async () => {
      mailService.sendTemplateEmail.mockRejectedValue(new Error('smtp down'));

      await expect(
        processor.process(
          buildJob({
            to: 'user@example.com',
            subject: 'Course approved',
            template: 'course-approved',
          }),
        ),
      ).rejects.toThrow('smtp down');
    });

    it('logs a debug line describing the job and attempt number', async () => {
      mailService.sendTemplateEmail.mockResolvedValue(undefined);

      await processor.process(
        buildJob(
          {
            to: 'user@example.com',
            subject: 'Course approved',
            template: 'course-approved',
          },
          { id: 'job-42', attemptsMade: 1 },
        ),
      );

      expect(Logger.prototype.debug).toHaveBeenCalledWith(
        'Processing notification email job job-42 (attempt 2)',
      );
    });
  });

  describe('onFailed()', () => {
    it('logs a warning when attempts remain', () => {
      processor.onFailed(
        buildJob({}, { attemptsMade: 2 }) as any,
        new Error('smtp timeout'),
      );

      expect(Logger.prototype.warn).toHaveBeenCalledWith(
        'Notification email job job-1 failed (attempt 2/5), will retry: smtp timeout',
      );
      expect(Logger.prototype.error).not.toHaveBeenCalled();
    });

    it('logs an error with the stack once the attempts are exhausted', () => {
      const error = new Error('smtp down');

      processor.onFailed(buildJob({}, { attemptsMade: 5 }) as any, error);

      expect(Logger.prototype.error).toHaveBeenCalledWith(
        'Notification email job job-1 permanently failed after 5 attempts: smtp down',
        error.stack,
      );
      expect(Logger.prototype.warn).not.toHaveBeenCalled();
    });

    it('treats a job without attempts options as exhausted after a single attempt', () => {
      processor.onFailed(
        buildJob({}, { attemptsMade: 1, opts: {} }) as any,
        new Error('smtp down'),
      );

      expect(Logger.prototype.error).toHaveBeenCalledTimes(1);
      expect(Logger.prototype.warn).not.toHaveBeenCalled();
    });
  });

  describe('NOTIFICATION_EMAIL_JOB_OPTIONS', () => {
    it('keeps the documented retry and retention policy stable', () => {
      expect(NOTIFICATION_EMAIL_JOB_OPTIONS).toEqual({
        attempts: 5,
        backoff: { type: 'exponential', delay: 5_000 },
        removeOnComplete: 100,
        removeOnFail: false,
      });
    });
  });
});
