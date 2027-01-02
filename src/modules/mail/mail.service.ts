import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

const LOGO = 'https://res.cloudinary.com/dpfqbb9pl/image/upload/v1708720135/gender_neutral_avatar_ruxcpg.jpg';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    const port = Number(this.config.get<string>('MAIL_PORT', '587'));
    const secureEnv = this.config.get<string>('MAIL_SECURE');
    const secure = secureEnv ? secureEnv === 'true' : port === 465;
    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('MAIL_HOST', 'smtp.gmail.com'),
      port,
      secure,
      auth: {
        user: this.config.get<string>('MAIL_USER'),
        pass: this.config.get<string>('MAIL_PASSWORD'),
      },
    });
    this.from = this.config.get<string>('MAIL_FROM', 'Books Ville <noreply@example.com>') as string;
  }

  async sendVerificationEmail(to: string, firstName: string, verifyUrl: string): Promise<void> {
    const html = this.templateEmail({
      firstName,
      description: 'Welcome to Books Ville! Please verify your email address to activate your account.',
      action: 'Verify Email',
      url: verifyUrl,
      serviceProvider: 'Books Ville Customer Portal Service',
    });
    await this.send(to, 'Books Ville | Verify Your Email', html);
  }

  async sendForgotPasswordEmail(to: string, firstName: string, resetUrl: string): Promise<void> {
    const html = this.templateEmail({
      firstName,
      description: 'We received a request to reset your password. Click the button below to choose a new one.',
      action: 'Reset Password',
      url: resetUrl,
      serviceProvider: 'Books Ville Customer Portal Service',
    });
    await this.send(to, 'Books Ville | Password Reset', html);
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html });
    } catch (err) {
      this.logger.error(`Failed to send mail to ${to}: ${(err as Error).message}`);
      throw err;
    }
  }

  private templateEmail(opts: {
    firstName: string;
    description: string;
    action: string;
    url: string;
    serviceProvider: string;
  }): string {
    return `
      <div style='padding: 1rem; background-color: white; color: black'>
        <p style='text-align: center'>
          <img src='${LOGO}' style='width: 8rem' alt='Books Ville' />
          <p style='font-family: Academy Engraved LET; font-size: 20px; text-align: center'>BOOKSVILLE</p>
        </p>
        <hr style='color: black' />
        <p>Hi, ${opts.firstName}</p>
        <p>${opts.description}</p>
        <a href='${opts.url}' style='padding: 0.7rem; background-color: #27AE60; text-decoration: none; border-radius: 0.3rem; color: white; display: inline-block'>${opts.action}</a>
        <p>Thank you.<br />${opts.serviceProvider}</p>
      </div>
    `;
  }
}
