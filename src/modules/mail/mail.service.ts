import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface SendTemplateEmailPayload {
  to: string;
  subject: string;
  template: string;
  context?: Record<string, unknown>;
}

/**
 * SMTP delivery seam used by the notification email processor.
 *
 * The processor owns queue concerns (retries, dead-lettering, logging) while
 * this service owns transport configuration, so each stays independently
 * testable and reusable for other transactional mail.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.config.get('SMTP_HOST'),
      port: this.config.get<number>('SMTP_PORT', 587),
      secure: false,
      auth: {
        user: this.config.get('SMTP_USER'),
        pass: this.config.get('SMTP_PASS'),
      },
    });
  }

  async sendTemplateEmail(payload: SendTemplateEmailPayload): Promise<void> {
    const platformName = this.config.get('PLATFORM_NAME', 'SorobanLard');
    const context = payload.context ?? {};
    const text = Object.keys(context).length
      ? Object.entries(context)
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n')
      : payload.template;

    await this.transporter.sendMail({
      from: this.config.get('EMAIL_FROM', 'noreply@sorobanlard.com'),
      to: payload.to,
      subject: `📬 ${platformName} — ${payload.subject}`,
      text,
    });
  }
}
