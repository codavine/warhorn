import { describe, expect, it } from "vitest";
import { PreviewController } from "../src/controllers/preview.controller.js";
import { resolveWarhornConfig } from "../src/config.js";
import { TemplatesDiscoveryService } from "../src/discovery/templates-discovery.service.js";
import { I18nResourceService } from "../src/i18n/i18n-resource.service.js";
import { TemplateRendererService } from "../src/renderer/template-renderer.service.js";
import { TransportRegistryService } from "../src/transport/transport-registry.service.js";
import { MailDispatchService } from "../src/transport/mail-dispatch.service.js";

describe("template compile endpoint", () => {
  it("returns rendered email output without sending it", async () => {
    const config = resolveWarhornConfig(
      { studio: { enabled: false } },
      process.cwd()
    );
    const i18n = new I18nResourceService(config);
    const discovery = new TemplatesDiscoveryService(config);
    const renderer = new TemplateRendererService(config, i18n);
    const transports = new TransportRegistryService(config);
    const mail = new MailDispatchService(config, transports);
    const controller = new PreviewController(config, discovery, i18n, renderer, transports, mail);

    const result = await controller.compileTemplate("invoice", {
      locale: "en",
      props: { customerName: "Ada Lovelace" }
    });

    expect(result.subject).toBe("Invoice WH-2026-1042 from Warhorn");
    expect(result.html).toContain("Ada Lovelace");
    expect(result.text).toContain("$77.76");
    expect(mail.log).toEqual([]);
  });
});
