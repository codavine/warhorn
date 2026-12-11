import { describe, expect, it } from "vitest";
import { resolveWarhornConfig } from "../src/config.js";
import { AppModule } from "../src/app.module.js";
import { PreviewGateway } from "../src/gateway/preview.gateway.js";

describe("Studio configuration", () => {
  it("enables the Studio by default", () => {
    const config = resolveWarhornConfig({});
    const appModule = AppModule.register(config);

    expect(config.studio.enabled).toBe(true);
    expect(appModule.imports).toHaveLength(1);
    expect(appModule.providers).toContain(PreviewGateway);
  });

  it("can disable the Studio without disabling API providers", () => {
    const config = resolveWarhornConfig({ studio: { enabled: false } });
    const appModule = AppModule.register(config);

    expect(config.studio.enabled).toBe(false);
    expect(appModule.imports).toHaveLength(0);
    expect(appModule.providers).not.toContain(PreviewGateway);
    expect(appModule.controllers).toHaveLength(1);
  });
});
