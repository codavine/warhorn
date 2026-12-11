import { BadRequestException } from "@nestjs/common";
import type { RenderResult, TemplateMetadata } from "@warhorn/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PreviewController } from "../src/controllers/preview.controller.js";
import { resolveWarhornConfig } from "../src/config.js";
import { TemplatesDiscoveryService } from "../src/discovery/templates-discovery.service.js";
import { I18nResourceService } from "../src/i18n/i18n-resource.service.js";
import { TemplateRendererService } from "../src/renderer/template-renderer.service.js";
import { MailDispatchService } from "../src/transport/mail-dispatch.service.js";
import { TransportRegistryService } from "../src/transport/transport-registry.service.js";

const rendered: RenderResult = {
  html: "<html>Invoice</html>",
  text: "Invoice",
  defaultProps: {},
  description: "An invoice email",
  subject: "Invoice ready",
  locale: "en",
  availableLocales: ["en"]
};

function createController() {
  const config = resolveWarhornConfig({}, process.cwd());
  const discovery = new TemplatesDiscoveryService(config);
  const i18n = new I18nResourceService(config);
  const renderer = new TemplateRendererService(config, i18n);
  const transports = new TransportRegistryService(config);
  const mail = new MailDispatchService(config, transports);
  const controller = new PreviewController(
    config,
    discovery,
    i18n,
    renderer,
    transports,
    mail
  );
  return { config, discovery, i18n, renderer, transports, mail, controller };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PreviewController", () => {
  it("returns metadata for each discovered template", async () => {
    const { discovery, renderer, controller } = createController();
    const template = {
      name: "invoice",
      file: "/emails/invoice.tsx",
      relativeFile: "invoice.tsx"
    };
    const metadata: TemplateMetadata = {
      name: "invoice",
      file: template.file,
      description: "An invoice email",
      subject: "Invoice ready",
      defaultProps: {},
      availableLocales: ["en"]
    };
    vi.spyOn(discovery, "discover").mockReturnValue([template]);
    const metadataSpy = vi.spyOn(renderer, "metadata").mockResolvedValue(metadata);

    await expect(controller.getTemplates()).resolves.toEqual([metadata]);
    expect(metadataSpy).toHaveBeenCalledWith(template.file);
  });

  it("compiles a template with the requested props and locale without dispatching mail", async () => {
    const { discovery, renderer, mail, controller } = createController();
    vi.spyOn(discovery, "resolveName").mockReturnValue("/emails/invoice.tsx");
    const renderSpy = vi.spyOn(renderer, "render").mockResolvedValue(rendered);
    const dispatchSpy = vi.spyOn(mail, "dispatch");
    const request = { locale: "fr", props: { customer: "Ada" } };

    await expect(controller.compileTemplate("invoice", request)).resolves.toBe(rendered);
    expect(renderSpy).toHaveBeenCalledWith("/emails/invoice.tsx", request.props, "fr");
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it("sends a rendered template using configured sender and default locale", async () => {
    const { config, discovery, renderer, mail, controller } = createController();
    vi.spyOn(discovery, "resolveName").mockReturnValue("/emails/invoice.tsx");
    vi.spyOn(renderer, "render").mockResolvedValue(rendered);
    const dispatchSpy = vi.spyOn(mail, "dispatch").mockResolvedValue({
      provider: "mailpit",
      locale: config.i18n.defaultLocale,
      messageId: "message-123",
      durationMs: 8
    });

    await expect(
      controller.sendTemplate("invoice", { to: "ada@example.com" })
    ).resolves.toEqual({
      status: "sent",
      provider: "mailpit",
      locale: "en",
      messageId: "message-123",
      durationMs: 8
    });
    expect(dispatchSpy).toHaveBeenCalledWith(
      {
        from: config.defaultFrom,
        to: "ada@example.com",
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text
      },
      undefined,
      config.i18n.defaultLocale
    );
  });

  it.each([
    ["empty recipient", ""],
    ["empty recipient list", []]
  ])("rejects an %s before rendering or sending", async (_description, to) => {
    const { renderer, mail, controller } = createController();
    const renderSpy = vi.spyOn(renderer, "render");
    const dispatchSpy = vi.spyOn(mail, "dispatch");

    await expect(
      controller.sendTemplate("invoice", { to })
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(renderSpy).not.toHaveBeenCalled();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it("returns provider and locale configuration", async () => {
    const { config, i18n, transports, controller } = createController();
    vi.spyOn(i18n, "getAvailableLocales").mockReturnValue(["en", "fr"]);
    vi.spyOn(transports, "listProviders").mockResolvedValue([
      { name: "mailpit", connected: true }
    ]);
    vi.spyOn(transports, "getDefaultName").mockReturnValue("mailpit");

    await expect(controller.getProviders()).resolves.toEqual({
      providers: [{ name: "mailpit", connected: true }],
      defaultTransport: "mailpit",
      i18n: {
        locales: ["en", "fr"],
        defaultLocale: config.i18n.defaultLocale
      }
    });
  });

  it("exposes the in-memory send log", () => {
    const { mail, controller } = createController();
    mail.log.push({
      id: "log-1",
      provider: "mailpit",
      locale: "en",
      to: "ada@example.com",
      from: "warhorn@example.com",
      subject: "Invoice ready",
      messageId: "message-123",
      durationMs: 8,
      sentAt: "2026-12-10T00:00:00.000Z"
    });

    expect(controller.getSendLog()).toBe(mail.log);
    expect(controller.getSendLog()).toHaveLength(1);
  });
});
