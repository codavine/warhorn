import type { ResolvedWarhornConfig, WarhornConfig } from "@warhorn/core";
import path from "node:path";

export function resolveWarhornConfig(
  config: WarhornConfig = {},
  cwd = process.cwd()
): ResolvedWarhornConfig {
  const localesDir = config.i18n?.localesDir ?? "./locales";
  const emailsDir = config.emailsDir ?? "./emails";
  const transports = config.transports ?? {};

  if (Object.keys(transports).length === 0) {
    transports.mailpit = {
      type: "smtp",
      host: "localhost",
      port: 1025
    };
  }

  return {
    emailsDir: path.resolve(cwd, emailsDir),
    defaultFrom: config.defaultFrom ?? "Warhorn <warhorn@localhost>",
    defaultTransport: config.defaultTransport ?? "mailpit",
    transports,
    i18n: {
      localesDir: path.resolve(cwd, localesDir),
      locales: config.i18n?.locales ?? [],
      defaultLocale: config.i18n?.defaultLocale ?? "en",
      defaultNamespace: config.i18n?.defaultNamespace ?? "emails"
    },
    studio: {
      enabled: config.studio?.enabled ?? true
    }
  };
}
