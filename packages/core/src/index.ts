export interface SendMailPayload {
  from: string;
  to: string | string[];
  subject: string;
  html: string;
  text: string;
}

export interface MailSendResult {
  messageId: string;
}

export interface MailTransportStrategy {
  readonly name: string;
  send(payload: SendMailPayload): Promise<MailSendResult>;
  verifyConnection?(): Promise<boolean>;
}

export interface SmtpTransportConfig {
  type: "smtp";
  host: string;
  port: number;
  secure?: boolean;
  auth?: {
    user: string;
    pass: string;
  };
}

export interface HttpTransportConfig {
  type: "http";
  endpoint: string;
  headers?: Record<string, string>;
}

export type TransportConfig = SmtpTransportConfig | HttpTransportConfig;

export interface I18nConfig {
  localesDir?: string;
  locales?: string[];
  defaultLocale?: string;
  defaultNamespace?: string;
}

export interface StudioConfig {
  enabled?: boolean;
}

export interface WarhornConfig {
  emailsDir?: string;
  defaultFrom?: string;
  defaultTransport?: string;
  transports?: Record<string, TransportConfig>;
  i18n?: I18nConfig;
  studio?: StudioConfig;
}

export function defineConfig(config: WarhornConfig): WarhornConfig {
  return config;
}

export interface TemplateMetadata {
  name: string;
  file: string;
  description?: string;
  subject: string;
  defaultProps: Record<string, unknown>;
  availableLocales: string[];
}

export interface RenderResult {
  html: string;
  text: string;
  defaultProps: Record<string, unknown>;
  description?: string;
  subject: string;
  locale: string;
  availableLocales: string[];
}

export interface ResolvedWarhornConfig {
  emailsDir: string;
  defaultFrom: string;
  defaultTransport: string;
  transports: Record<string, TransportConfig>;
  i18n: Required<I18nConfig>;
  studio: Required<StudioConfig>;
}

export interface SendMailRequest {
  to: string | string[];
  from?: string;
  subject?: string;
  props?: Record<string, unknown>;
  locale?: string;
  provider?: string;
}

export interface SendMailResponse {
  status: "sent";
  provider: string;
  locale: string;
  messageId: string;
  durationMs: number;
}
