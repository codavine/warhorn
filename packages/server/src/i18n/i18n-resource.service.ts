import { Inject, Injectable } from "@nestjs/common";
import fs from "node:fs";
import path from "node:path";
import i18next, { type i18n, type Resource } from "i18next";
import type { ResolvedWarhornConfig } from "@warhorn/core";

@Injectable()
export class I18nResourceService {
  constructor(@Inject("WARHORN_CONFIG") private readonly config: ResolvedWarhornConfig) {}

  getResources(): Resource {
    const resources: Resource = {};
    if (!fs.existsSync(this.config.i18n.localesDir)) return resources;

    for (const locale of fs.readdirSync(this.config.i18n.localesDir, { withFileTypes: true })) {
      if (!locale.isDirectory()) continue;
      const namespaceDir = path.join(this.config.i18n.localesDir, locale.name);
      if (!fs.existsSync(namespaceDir)) continue;
      resources[locale.name] = {};
      for (const file of fs.readdirSync(namespaceDir)) {
        if (!file.endsWith(".json")) continue;
        const namespace = file.slice(0, -5);
        resources[locale.name][namespace] = JSON.parse(
          fs.readFileSync(path.join(namespaceDir, file), "utf8")
        );
      }
    }
    return resources;
  }

  getAvailableLocales(): string[] {
    const fromDisk = fs.existsSync(this.config.i18n.localesDir)
      ? fs.readdirSync(this.config.i18n.localesDir, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name)
      : [];
    return [...new Set([...this.config.i18n.locales, ...fromDisk])].sort();
  }

  async createScopedInstance(locale: string): Promise<i18n> {
    const instance = i18next.createInstance();
    await instance.init({
      lng: locale,
      fallbackLng: this.config.i18n.defaultLocale,
      defaultNS: this.config.i18n.defaultNamespace,
      ns: [this.config.i18n.defaultNamespace],
      resources: this.getResources(),
      initImmediate: false,
      interpolation: { escapeValue: false }
    });
    return instance;
  }
}
