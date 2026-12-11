import { Inject, Injectable } from "@nestjs/common";
import type { ResolvedWarhornConfig, SendMailPayload } from "@warhorn/core";
import { TransportRegistryService } from "./transport-registry.service.js";

export interface SendLogEntry {
  id: string;
  provider: string;
  locale: string;
  to: string | string[];
  from: string;
  subject: string;
  messageId: string;
  durationMs: number;
  sentAt: string;
}

@Injectable()
export class MailDispatchService {
  readonly log: SendLogEntry[] = [];

  constructor(
    @Inject("WARHORN_CONFIG") private readonly config: ResolvedWarhornConfig,
    private readonly registry: TransportRegistryService
  ) {}

  async dispatch(payload: SendMailPayload, providerName: string | undefined, locale: string): Promise<{
    provider: string;
    locale: string;
    messageId: string;
    durationMs: number;
  }> {
    const started = Date.now();
    const transport = this.registry.get(providerName);
    const result = await transport.send(payload);
    const durationMs = Date.now() - started;
    this.log.unshift({
      id: crypto.randomUUID(),
      provider: transport.name,
      locale,
      to: payload.to,
      from: payload.from,
      subject: payload.subject,
      messageId: result.messageId,
      durationMs,
      sentAt: new Date().toISOString()
    });
    if (this.log.length > 100) this.log.pop();
    return { provider: transport.name, locale, messageId: result.messageId, durationMs };
  }
}
