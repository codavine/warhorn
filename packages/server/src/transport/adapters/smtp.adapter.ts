import type { MailTransportStrategy, SendMailPayload, SmtpTransportConfig } from "@warhorn/core";
import nodemailer from "nodemailer";

export class SmtpTransportAdapter implements MailTransportStrategy {
  readonly name: string;
  private readonly transporter: nodemailer.Transporter;

  constructor(name: string, config: SmtpTransportConfig) {
    this.name = name;
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.auth
    });
  }

  async send(payload: SendMailPayload): Promise<{ messageId: string }> {
    const result = await this.transporter.sendMail(payload);
    return { messageId: result.messageId };
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch {
      return false;
    }
  }
}
