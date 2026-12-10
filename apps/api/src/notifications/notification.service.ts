import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

export type CodePurpose = 'VERIFICATION' | 'PASSWORD_RESET';

export type CodeDeliveryResult = {
  delivered: boolean;
};

/**
 * Entrega de códigos de verificação e recuperação.
 *
 * - E-mail: SMTP configurado por SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASSWORD/SMTP_FROM.
 * - WhatsApp: ainda sem provedor. O código não é entregue (só aparece como
 *   developmentCode fora de produção). Implementar aqui quando houver provedor.
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    this.from =
      config.get<string>('SMTP_FROM') ?? 'Lambkin <no-reply@lambkin.app>';

    if (!host) {
      this.transporter = null;
      return;
    }

    const port = Number(config.get<string>('SMTP_PORT') ?? 587);
    const user = config.get<string>('SMTP_USER');
    const pass = config.get<string>('SMTP_PASSWORD');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass } : undefined,
    });
  }

  get emailEnabled() {
    return this.transporter !== null;
  }

  async sendCode(input: {
    channel: 'EMAIL' | 'WHATSAPP';
    to: string;
    code: string;
    purpose: CodePurpose;
    recipientName: string;
  }): Promise<CodeDeliveryResult> {
    if (input.channel === 'WHATSAPP') {
      this.logger.warn(
        'Envio por WhatsApp ainda não possui provedor configurado. Código não entregue.',
      );
      return { delivered: false };
    }

    if (!this.transporter) {
      this.logger.warn(
        'SMTP não configurado (SMTP_HOST). Código de e-mail não entregue.',
      );
      return { delivered: false };
    }

    const subject =
      input.purpose === 'VERIFICATION'
        ? 'Seu código de verificação do Lambkin'
        : 'Seu código para redefinir a senha do Lambkin';

    const action =
      input.purpose === 'VERIFICATION'
        ? 'confirmar sua conta'
        : 'redefinir sua senha';

    const text = [
      `Olá, ${input.recipientName}!`,
      '',
      `Use o código abaixo para ${action}:`,
      '',
      input.code,
      '',
      'O código vale por 10 minutos. Se você não pediu, ignore este e-mail.',
    ].join('\n');

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: input.to,
        subject,
        text,
      });
      return { delivered: true };
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail: ${error instanceof Error ? error.message : String(error)}`,
      );
      return { delivered: false };
    }
  }
}
