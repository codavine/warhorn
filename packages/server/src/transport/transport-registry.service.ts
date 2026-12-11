import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { MailTransportStrategy, ResolvedWarhornConfig } from "@warhorn/core";
import { SmtpTransportAdapter } from "./adapters/smtp.adapter.js";

@Injectable()
export class TransportRegistryService {
  private readonly transports = new Map<string, MailTransportStrategy>();

  constructor(@Inject("WARHORN_CONFIG") private readonly config: ResolvedWarhornConfig) {
    for (const [name, transport] of Object.entries(config.transports)) {
      if (transport.type === "smtp") {
        this.transports.set(name, new SmtpTransportAdapter(name, transport));
      }
    }
  }

  get(name?: string): MailTransportStrategy {
    const providerName = name ?? this.config.defaultTransport;
    const transport = this.transports.get(providerName);
    if (!transport) throw new NotFoundException(`Email provider "${providerName}" is not configured`);
    return transport;
  }

  async listProviders(): Promise<Array<{ name: string; connected: boolean }>> {
    const providers = [];
    for (const [name, transport] of this.transports) {
      providers.push({
        name,
        connected: transport.verifyConnection ? await transport.verifyConnection() : true
      });
    }
    return providers;
  }

  getDefaultName(): string {
    return this.config.defaultTransport;
  }
}
